'use strict';

/**
 * oma resume — 会话恢复扫描（RECOVERY_TESTPLAN.md 的实现）
 *
 * 启动扫描顺序（ARCHITECTURE.md §4）：
 *   standalone.json → loop.json → tune-current.json → trajectory.jsonl orphans
 *   → experiments/<exp>/config.json → decision_log（cards，真源）→ lint → [可选] flux task info
 *
 * 裁决规则（RECOVERY_TESTPLAN §1.2）：
 *   R-1 本地冲突: decision_log csv > experiments/config.json > loop.json > trajectory.jsonl
 *   R-2 外部仲裁: flux task info 的 taskStatus 为运行时事实
 *   R-3 镜像损坏不阻塞: trajectory 可从真源重建
 *   R-4 真源损坏 = 恢复失败: 停止自动恢复，呼叫人
 *   R-5 恢复幂等: 同一恢复点重复恢复，本地变更完全相同
 *
 * 默认 dry-run（只出报告不改文件）；--apply 才执行修正（loop.json 依 R-1、trajectory 依 R-3）。
 * csv 真源本命令只读不写。
 */

const fs   = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const execution = require('../utils/execution');
const summary = require('../utils/summary');
const { STATUS_NAMES, queryTask } = execution;
const { OMA, pkgRoot, exists, readJSON } = require('../utils/paths');
const { header, section, ok, warn, fail, info, kv, blank, log, color } = require('../utils/print');


// CSV 行解析（处理引号内逗号与 "" 转义）
function parseCsvLine(line) {
  const out = [];
  let cur = '', inQ = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQ) {
      if (ch === '"') {
        if (line[i + 1] === '"') { cur += '"'; i++; } else { inQ = false; }
      } else { cur += ch; }
    } else if (ch === '"') { inQ = true; }
    else if (ch === ',') { out.push(cur); cur = ''; }
    else { cur += ch; }
  }
  out.push(cur);
  return out;
}

// 读取 decision_log csv（返回 { header, rows, malformed }——malformed=字段数不足的行号）
function readDecisionLog(csvPath) {
  const text = fs.readFileSync(csvPath, 'utf8');
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (!lines.length) return { header: [], rows: [], malformed: [] };
  const header = parseCsvLine(lines[0]);
  const rows = [], malformed = [];
  for (let i = 1; i < lines.length; i++) {
    const fields = parseCsvLine(lines[i]);
    if (fields.length < header.length) { malformed.push(i + 1); continue; }
    const row = {};
    header.forEach((h, ci) => { row[h] = fields[ci] ?? ''; });
    rows.push({ lineNo: i + 1, ...row });
  }
  return { header, rows, malformed };
}

// 发现全部任务卡账本: .oma/cards/*/decision_log_*.csv
function discoverLedgers(cwd) {
  const cardsDir = path.join(OMA.dir(cwd), 'cards');
  const ledgers = [];
  if (!exists(cardsDir)) return ledgers;
  for (const card of fs.readdirSync(cardsDir, { withFileTypes: true })) {
    if (!card.isDirectory()) continue;
    for (const f of fs.readdirSync(path.join(cardsDir, card.name))) {
      if (f.startsWith('decision_log') && f.endsWith('.csv')) {
        ledgers.push({ card: card.name, csv: path.join(cardsDir, card.name, f) });
      }
    }
  }
  return ledgers;
}

// 真源 lint（R-4）：调 vendored tools/decision_log_lint.py 全文件审计
function runLint(csvPath) {
  const lint = path.join(pkgRoot(), 'tools', 'decision_log_lint.py');
  if (!exists(lint)) return { ok: null, note: 'lint 脚本缺失（tools/ 未安装）', output: '' };
  for (const py of ['python', 'python3']) {
    try {
      const out = execFileSync(py, [lint, csvPath], { encoding: 'utf8', timeout: 30000 });
      return { ok: true, note: '', output: out };
    } catch (e) {
      if (e.code === 'ENOENT') continue;                    // 该 python 不存在，试下一个
      const out = (e.stdout || '') + (e.stderr || '');
      if (typeof e.status === 'number') return { ok: false, note: '', output: out }; // lint 判拒绝
      return { ok: null, note: `lint 执行异常: ${e.message}`, output: out };
    }
  }
  return { ok: null, note: 'python/python3 均不可用——lint 跳过，回退内置行完整性检查', output: '' };
}

// trajectory.jsonl 解析（容错：坏行计数，不抛异常）
function readTrajectory(cwd) {
  const p = OMA.trajectory(cwd);
  const result = { exists: exists(p), events: [], corruptLines: 0 };
  if (!result.exists) return result;
  const lines = fs.readFileSync(p, 'utf8').split('\n').filter((l) => l.trim().length > 0);
  for (const line of lines) {
    try {
      result.events.push(JSON.parse(line));
    } catch { result.corruptLines++; }
  }
  return result;
}

// experiments/*/config.json 扫描（crash-recoverable：create 前即写入）
function readExperiments(cwd) {
  const expDir = OMA.experiments(cwd);
  const exps = [];
  if (!exists(expDir)) return exps;
  for (const d of fs.readdirSync(expDir, { withFileTypes: true })) {
    if (!d.isDirectory()) continue;
    const cfg = readJSON(path.join(expDir, d.name, 'config.json'));
    if (!cfg) continue;
    exps.push({
      expId: cfg.expId || d.name,
      gmTaskId: cfg.gmTaskId || null,
      phase: cfg.phase || null,
      hasResults: exists(path.join(expDir, d.name, 'results.json')),
      config: cfg,
    });
  }
  return exps;
}

// 决策表（RECOVERY_TESTPLAN §2）
function disposition(status, startTime) {
  switch (String(status)) {
    case '1': case '2': case '4':
      return { kind: 'attach', label: `接续（${STATUS_NAMES[status] || status}，等待/排队）` };
    case '3':
      return { kind: 'attach', label: '接续: 重挂后台轮询（同一 taskId）' };
    case '5':
      return { kind: 'collect', label: '收结果: 走 S7（flux task model list / data keys）' };
    case '7':
      return { kind: 'failed', label: '失败分支: 任务被停止' };
    case '6':
      // 0918 坑: 排队中被平台静默终止 → status=6 且 startTime 为空
      if (!startTime || startTime === null || startTime === 'None' || startTime === '')
        return { kind: 'lost', label: 'lost: 排队中被平台静默终止（0918 坑）——记 lost 后按卡分支' };
      return { kind: 'failed', label: '失败分支: 存 error.log 后按任务卡 §4 路由' };
    case 'notfound':
      return { kind: 'lost', label: 'lost: 任务查无——trajectory 记 lost，按卡分支决定重 create' };
    default:
      return { kind: 'unknown', label: `未知状态码 ${status}——需人工` };
  }
}

// R-3: 从真源（csv + experiments）重建 trajectory 镜像
function rebuildTrajectory(cwd, ledgers, exps) {
  const lines = [];
  const taskByExp = new Map(exps.map((e) => [e.expId, e.gmTaskId]));
  for (const { card, csv } of ledgers) {
    const { rows } = readDecisionLog(csv);
    for (const row of rows) {
      const expId = row.exp_ref;
      const taskId = taskByExp.get(expId) || taskByExp.get(expId.split('/')[0]) || null;
      const base = { phase: 'train', expId, gmTaskId: taskId, card };
      lines.push(JSON.stringify({ ...base, ts: `${row.date}T00:00:00Z`, event: 'started' }));
      const outcome = (row.outcome || '').trim();
      if (outcome && outcome !== '待定') {
        lines.push(JSON.stringify({ ...base, ts: `${row.date}T00:00:00Z`, event: 'completed', outcome }));
      }
    }
  }
  return lines;
}

async function resume({ cwd = process.cwd(), apply = false, query = true, json = false, writeSummary = false } = {}) {
  if (writeSummary) query = false; // materializing local views never causes cloud queries
  const sourceBefore = writeSummary ? summary.inputFingerprint(cwd) : null;
  const report = {
    command: 'oma resume',
    cwd,
    apply,
    mode: null, pointer: null, tune: null, control: null, controlError: null,
    cards: [], orphans: [], lint: [],
    mirror: null, arbitration: [],
    verdict: null, verdictReason: '',
  };

  // ── 1. standalone.json（模式指针）────────────────────────────────────────
  const standalone = readJSON(path.join(OMA.dir(cwd), 'standalone.json'));
  if (standalone) {
    report.mode = { stage: standalone.stage, reason: standalone.reason || '', enteredAt: standalone.enteredAt };
  }

  // ── 2. loop.json（断点指针，advisory）───────────────────────────────────
  let loop;
  try {
    loop = execution.readObject(path.join(OMA.dir(cwd), 'loop.json'), true);
    report.control = execution.controlState(loop);
  } catch (e) {
    report.controlError = e.message;
    report.control = { loop: false, monitor: false, evaluation: false, retry: false };
  }
  if (loop && loop.exp_id) report.pointer = { lap: loop.lap, round: execution.roundLabel(execution.roundFor(cwd, loop.exp_id)), stage: loop.stage, exp_id: loop.exp_id, hypothesis: loop.hypothesis || '', pauseReason: loop.pauseReason || null };

  // ── 3. tune-current.json────────────────────────────────────────────────
  const tune = readJSON(path.join(OMA.dir(cwd), 'tune-current.json'));
  if (tune) report.tune = { tuneId: tune.tuneId, phase: tune.phase };

  // ── 4. decision_log（真源）+ lint（R-4）─────────────────────────────────
  const ledgers = discoverLedgers(cwd);
  const lintHardFail = [];
  for (const { card, csv } of ledgers) {
    let parsed = null;
    try { parsed = readDecisionLog(csv); } catch { parsed = { header: [], rows: [], malformed: [] }; }
    const unresolved = parsed.rows.filter((r) => !(r.outcome || '').trim() || (r.outcome || '').trim() === '待定');
    const latest = unresolved.length ? unresolved[unresolved.length - 1] : (parsed.rows.length ? parsed.rows[parsed.rows.length - 1] : null);
    const lint = runLint(csv);
    const lintOwn = parsed.malformed.length > 0
      ? { ok: false, note: `内置检查: 行 ${parsed.malformed.join(',')} 字段数不足（半行）` }
      : { ok: true, note: '' };
    const entry = {
      card, csv: path.relative(cwd, csv), totalRows: parsed.rows.length,
      unresolved: unresolved.map((r) => r.exp_ref),
      latest: latest ? { exp_ref: latest.exp_ref, outcome: (latest.outcome || '').trim() } : null,
      lint: lint.ok === null ? { ok: null, note: lint.note || lintOwn.note } : lint,
      lintMalformed: parsed.malformed,
    };
    if (lint.ok === false || lintOwn.ok === false) { entry.lintFailed = true; lintHardFail.push(card); }
    report.cards.push(entry);
  }

  // ── 5. trajectory 镜像 + experiments 事实 → orphan 检测─────────────────
  const traj = readTrajectory(cwd);
  report.mirror = { exists: traj.exists, events: traj.events.length, corruptLines: traj.corruptLines };
  const exps = readExperiments(cwd);

  const startedSet = new Set();
  const terminalSet = new Set();
  for (const ev of traj.events) {
    const id = ev.expId || ev.exp_id;
    if (!id) continue;
    if (ev.event === 'started') startedSet.add(id);
    if (['completed', 'failed', 'lost'].includes(ev.event)) terminalSet.add(id);
  }

  for (const exp of exps) {
    const terminal = execution.terminalFor(exp.config);
    if (!exp.gmTaskId || (exp.hasResults && !terminal)) continue; // 旧实例保留已有结果语义；新执行记录不能靠文件存在绕过收口
    if (terminalSet.has(exp.expId) && !terminal) continue;                            // trajectory 已终判 → 非孤儿
    // 孤儿判据: 有任务绑定 + 无结果 + trajectory 无终判事件
    // （config.json 在 create 前写入、gmTaskId 在 create 后回填——两者都在则任务确实存在过）
    let registered = null;
    for (const { csv } of ledgers) {
      const { rows } = readDecisionLog(csv);
      registered = rows.find((r) => r.exp_ref === exp.expId || r.exp_ref.startsWith(exp.expId + '/') || (exp.expId && r.exp_ref.includes(exp.expId))) || registered;
    }
    const closed = registered ? !!registered.outcome?.trim() && registered.outcome.trim() !== '待定' : terminalSet.has(exp.expId);
    if (terminal?.notifiedAt && exp.hasResults && closed) continue;
    const orphan = { expId: exp.expId, taskId: exp.gmTaskId, phase: exp.phase, registered: !!registered };
    const routeFinished = () => {
      if (!terminal) return { kind: 'notify', label: '先 oma run watch 持久记录终态，再向用户通知；不直接评估' };
      if (!terminal.notifiedAt) return { kind: 'notify', label: '终态通知待发送；实际通知后 oma run notified，不重复启动训练' };
      if (!report.control.evaluation) return { kind: 'held', label: '评估已暂停；保留训练终态，不自动验收或续训' };
      let ready;
      try { ready = execution.executionStatus(execution.experiment(cwd, exp.expId)); }
      catch (e) { return { kind: 'verify', label: '交付待核验: ' + e.message }; }
      return ready.canEvaluate ? { kind: 'collect', label: '通知与模型交付已核验，可进入独立 S7 行为验收' }
        : { kind: 'verify', label: '先核验本轮最终模型身份、实际加载与状态推进；交付失败不是行为失败' };
    };
    if (terminal) {
      orphan.query = { localTerminal: true, status: terminal.status, name: STATUS_NAMES[terminal.status] };
      orphan.disposition = terminal.status === '5' ? routeFinished()
        : (!terminal.notifiedAt ? { kind: 'notify', label: '失败/停止终态待通知；通知后按任务卡处理，不自动重试' }
          : { kind: 'failed', label: report.control.retry ? '按任务卡失败分支处理（本命令不重试）' : '自动重试已暂停，保留失败证据' });
    } else if (!report.control.monitor) {
      orphan.query = { skipped: true };
      orphan.disposition = { kind: 'held', label: '看护已暂停，不查询平台、不重挂、不停止云训练' };
    } else if (query && exp.gmTaskId) {
      const q = queryTask(exp.gmTaskId, exp.config.execution?.account);
      if (q.ok) {
        const d = disposition(q.status, q.startTime);
        orphan.query = { status: q.status, name: STATUS_NAMES[q.status] || q.status, startTime: q.startTime };
        orphan.disposition = execution.TERMINAL.has(q.status) ? routeFinished() : d;
      } else {
        orphan.query = { failed: q.reason };
        orphan.disposition = { kind: 'manual', label: `查询失败: ${q.reason}——需人工 flux task info` };
      }
    } else {
      orphan.query = { skipped: true };
      orphan.disposition = { kind: 'pending-query', label: `待查询: flux task info --task-id ${exp.gmTaskId}` };
    }
    if (!startedSet.has(exp.expId)) orphan.warning = 'started 事件缺失（create 与 trajectory 追加间中断）';
    if (!registered) orphan.warning = 'S4 登记缺失（exp 无 decision_log 行）——create 先于登记崩溃的信号';
    report.orphans.push(orphan);
  }

  // ── 6. R-1 裁决: loop.json vs csv 最新未终判行──────────────────────────
  let loopFix = null;
  const unresolvedIds = [...new Set(report.cards.flatMap(c => c.unresolved))];
  const ambiguous = unresolvedIds.length > 1 && !unresolvedIds.includes(report.pointer?.exp_id);
  if (ambiguous) report.arbitration.push({ reason: '多个未闭合实验且当前指针不能消歧；不按目录顺序选择任务。' });
  if (report.pointer && unresolvedIds.length === 1) {
    const target = unresolvedIds[0];
    if (report.pointer.exp_id !== target) {
      loopFix = {
        from: report.pointer.exp_id, to: target,
        reason: `R-1: 真源唯一未终判行=${target}，loop.json 落后`,
      };
      report.arbitration.push(loopFix);
    }
  }

  // ── 7. R-3: 镜像损坏可重建──────────────────────────────────────────────
  const rebuildNeeded = traj.corruptLines > 0;
  if (rebuildNeeded) report.arbitration.push({ rebuildTrajectory: true, reason: `R-3: trajectory ${traj.corruptLines} 行损坏` });

  // ── 8. 判定─────────────────────────────────────────────────────────────
  const manualOrphans = report.orphans.filter((o) => ['manual', 'unknown'].includes(o.disposition.kind));
  if (report.controlError) { report.verdict = 'manual'; report.verdictReason = '执行权限无法读取: ' + report.controlError; }
  else if (ambiguous) { report.verdict = 'manual'; report.verdictReason = '多个未闭合实验需要明确当前绑定，不自动改指针'; }
  else if (lintHardFail.length) { report.verdict = 'manual'; report.verdictReason = `真源损坏（R-4）: 卡 ${lintHardFail.join(', ')} lint 拒绝——停止自动恢复，呼叫人`; }
  else if (manualOrphans.length) { report.verdict = 'manual'; report.verdictReason = `${manualOrphans.length} 个 orphan 需人工判定`; }
  else if (!report.control.loop) { report.verdict = 'paused'; report.verdictReason = 'loop 已暂停；仅按各独立权限处理通知/看护，不自动恢复决策或开新轮'; }
  else if (report.orphans.length) { report.verdict = 'auto-recoverable'; report.verdictReason = `${report.orphans.length} 个 orphan 均已按决策表路由`; }
  else { report.verdict = 'clean'; report.verdictReason = '无未闭合轮次，可开新轮'; }

  // ── 9. --apply 执行（全部确定性派生自真源，幂等）────────────────────────
  if (writeSummary && summary.inputFingerprint(cwd) !== sourceBefore) throw Error('Source facts changed during scan; no summary or recovery fix was written.');
  const applied = [];
  if (apply && report.verdict !== 'manual') {
    if (loopFix) {
      const loopPath = path.join(OMA.dir(cwd), 'loop.json');
      const next = { ...loop, exp_id: loopFix.to, updated_at: new Date().toISOString() };
      const target = exps.find(e => e.expId === loopFix.to);
      next.stage = target?.phase || 'unknown';
      next.hypothesis = target?.config.hypothesis || null;
      const round = execution.roundFor(cwd, loopFix.to);
      if (round) next.round = `r${round}`;
      else delete next.round; // Do not attach the previous experiment's label to a new pointer.
      const before = JSON.stringify(loop), after = JSON.stringify(next);
      if (before !== after) {
        execution.updateObject(loopPath, current => {
          if (JSON.stringify(current) !== before) throw Error('Loop changed during recovery; rescan.');
          return next;
        });
        applied.push(`loop.json: exp_id ${loopFix.from} → ${loopFix.to}（R-1）`);
      }
    }
    if (rebuildNeeded) {
      const lines = rebuildTrajectory(cwd, ledgers, exps);
      fs.writeFileSync(OMA.trajectory(cwd), lines.join('\n') + (lines.length ? '\n' : ''));
      applied.push(`trajectory.jsonl: 从真源重建 ${lines.length} 事件（R-3，镜像非真源）`);
    }
  }
  report.applied = applied;
  report.current = summary.currentFacts(cwd, report);
  report.summaryFiles = [];
  if (writeSummary && report.verdict !== 'manual') {
    report.sourceFingerprint = summary.inputFingerprint(cwd);
    report.summaryFiles = summary.writeSummaries(cwd, report, report.sourceFingerprint);
  }

  // ── 输出────────────────────────────────────────────────────────────────
  if (report.verdict === 'manual') process.exitCode = 1;
  if (json) { log(JSON.stringify(report, null, 2)); return report; }

  header('oma resume — 会话恢复扫描');
  blank();
  if (report.mode) { ok('模式', `standalone: ${report.mode.stage}${report.mode.reason ? `（${report.mode.reason}）` : ''}`); }
  else { info('模式', '正常门控模式（无 standalone.json）'); }

  if (report.pointer) {
    kv('断点', `${report.pointer.round} · lap ${report.pointer.lap} · stage ${report.pointer.stage} · ${report.pointer.exp_id}`);
    if (report.pointer.hypothesis) kv('假设', report.pointer.hypothesis);
  } else { info('断点', '无 loop.json（未进入迭代循环）'); }

  kv('执行权限', JSON.stringify(report.control));
  for (const file of report.summaryFiles) ok('派生摘要', file);
  if (report.controlError) fail('权限未知', report.controlError);
  if (report.tune) kv('tune 会话', `${report.tune.tuneId} · phase ${report.tune.phase}`);

  section('任务卡真源（decision_log）');
  if (!report.cards.length) { warn('无任务卡', '.oma/cards/ 下无账本'); }
  for (const c of report.cards) {
    if (c.lintFailed) {
      fail(c.card, `${c.totalRows} 行 · lint 拒绝（R-4）`);
      const out = (c.lint.output || c.lint.note || '').trim().split('\n').slice(0, 3);
      out.forEach((l) => info('lint', l));
    } else {
      ok(c.card, `${c.totalRows} 行 · lint ${c.lint.ok === null ? '跳过' : '通过'} · 未终判: ${c.unresolved.join(', ') || '无'}`);
    }
  }

  section('orphan 任务（started 无 completed）');
  if (!report.orphans.length) { ok('无 orphan', '全部轮次闭合'); }
  for (const o of report.orphans) {
    const icon = { attach: '✓', collect: '✓', failed: '!', lost: '!', 'pending-query': '·', notify: '!', verify: '!', held: '·', manual: '✗', unknown: '✗' }[o.disposition.kind];
    log(`  ${icon} ${color.bold(o.expId)} ${color.gray(`task ${o.taskId}`)}`);
    kv('处置', o.disposition.label, { indent: 8 });
    if (o.query && o.query.status) kv('平台状态', `${o.query.status} (${o.query.name})`, { indent: 8 });
    if (o.warning) kv('警告', o.warning, { indent: 8 });
  }

  section('裁决与修正');
  if (!report.arbitration.length) { ok('无冲突', '本地状态与真源一致'); }
  for (const a of report.arbitration) {
    if (a.rebuildTrajectory) warn('镜像损坏', a.reason);
    else warn('指针落后', `${a.reason}——${apply ? '已修正' : 'dry-run（--apply 生效）'}`);
  }

  section('执行结果');
  if (apply) { for (const a of applied) ok('已执行', a); if (!applied.length) info('无变更', '状态已一致，未写任何文件'); }
  else info('dry-run', '未修改任何文件（--apply 执行修正）');

  blank();
  const verdictColor = { clean: 'green', 'auto-recoverable': 'green', manual: 'red', paused: 'yellow' }[report.verdict];
  log(`  恢复结论: ${color[verdictColor](color.bold(report.verdict))} —— ${report.verdictReason}`);
  blank();

  return report;
}

module.exports = { resume, readDecisionLog, discoverLedgers, runLint };
