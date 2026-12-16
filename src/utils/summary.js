'use strict';

// Disposable views of existing facts, never an additional task state store.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { OMA } = require('./paths');
const { readObject, updateText, roundFor, roundLabel, terminalFor, STATUS_NAMES } = require('./execution');
const START = '<!-- OMA:CURRENT:START -->';
const END = '<!-- OMA:CURRENT:END -->';
const LAYERS = { readiness: '接入', training: '训练', behavior: '行为', owner_acceptance: '用户接受', overall: '总体目标', deployment: '部署验收' };
const STATES = new Set(['passed', 'failed', 'incomplete', 'unknown', 'not_applicable']);

function inputFingerprint(cwd) {
  const files = ['loop.json', 'tune-current.json', 'best.json', 'trajectory.jsonl'].map(f => path.join(OMA.dir(cwd), f));
  for (const [dir, names] of [['cards', null], ['experiments', ['config.json', 'results.json']]]) {
    const root = path.join(OMA.dir(cwd), dir);
    if (!fs.existsSync(root)) continue;
    for (const item of fs.readdirSync(root, { withFileTypes: true })) {
      if (!item.isDirectory()) continue;
      const child = path.join(root, item.name);
      for (const f of names || fs.readdirSync(child).filter(f => /^decision_log.*\.csv$/.test(f))) files.push(path.join(child, f));
    }
  }
  const hash = crypto.createHash('sha256');
  for (const file of files.sort()) {
    hash.update(JSON.stringify(path.relative(cwd, file)));
    const present = fs.existsSync(file);
    hash.update(present ? 'present\0' : 'missing\0');
    if (present) hash.update(fs.readFileSync(file));
    hash.update('\0');
  }
  return hash.digest('hex');
}

function currentFacts(cwd, report) {
  const pending = [...new Set(report.cards.flatMap(c => c.unresolved))];
  const fix = report.arbitration.find(a => a.to);
  const id = fix?.to || report.pointer?.exp_id || (pending.length === 1 ? pending[0] : null);
  const notes = [];
  function read(file) {
    try { return readObject(file, true); }
    catch { notes.push(`${path.relative(cwd, file)} 无法解析，相关字段未知`); return {}; }
  }
  const validId = typeof id === 'string' && /^[A-Za-z0-9_-]+$/.test(id);
  const dir = validId ? path.join(OMA.experiments(cwd), id) : null;
  let config = dir ? read(path.join(dir, 'config.json')) : {};
  let results = dir ? read(path.join(dir, 'results.json')) : {};
  if ((config.exp_id && config.exp_id !== id) || (config.expId && config.expId !== id)) {
    notes.push('config 实验身份冲突，执行与判定信息未知'); config = {}; results = {};
  }
  if ((results.exp_id && results.exp_id !== id) || (results.expId && results.expId !== id)) {
    notes.push('results 实验身份冲突，判定信息未知'); results = {};
  }
  if (results.assessment && config.gmTaskId && results.gmTaskId !== config.gmTaskId) {
    notes.push('results 未绑定当前任务，判定信息未知'); results = {};
  }
  const terminal = terminalFor(config);
  const assessment = {};
  for (const layer of Object.keys(LAYERS)) {
    const entry = results.assessment?.[layer];
    const evidence = Array.isArray(entry?.evidence) ? entry.evidence.filter(x => typeof x === 'string' && x.trim()) : [];
    const missing = evidence.filter(ref => {
      const file = ref.split('#')[0];
      if (!file || /^\w+:\/\//.test(file) || !dir) return true;
      const root = /^\.oma[\\/]/.test(file) ? cwd : dir;
      try { return !fs.statSync(path.resolve(root, file)).isFile(); } catch { return true; }
    });
    const supported = STATES.has(entry?.status) && (entry.status === 'unknown' ||
      (evidence.length > 0 && !missing.length && typeof entry.scope === 'string' && entry.scope.trim()));
    assessment[layer] = { status: supported ? entry.status : 'unknown', scope: entry?.scope || null, evidence };
    if (entry && !supported) notes.push(`${layer} 判定字段、范围或本地证据引用缺失，显示未知`);
  }
  const ledger = report.cards.filter(c => c.latest?.exp_ref === id).map(c => ({ source: c.csv, ...c.latest }));
  let round = '轮次未知';
  try { round = roundLabel(roundFor(cwd, id)); } catch { notes.push('轮次来源无法读取'); }
  return { expId: id, round, taskId: config.gmTaskId || null,
    goalRevision: results.goal_revision || config.goal_revision || config.goalRevision || null,
    protocolRef: results.protocol_ref || null, baselineRef: results.baseline_ref || null,
    stage: config.phase || (report.pointer?.exp_id === id ? report.pointer.stage : null),
    ledger, terminal: terminal ? { status: STATUS_NAMES[terminal.status], observedAt: terminal.observedAt, notifiedAt: terminal.notifiedAt } : null,
    assessment, notes };
}

const text = value => String(value ?? '未知').replace(/[\r\n`]/g, ' ').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function renderSummary(report) {
  const f = report.current;
  const lines = ['## OMA 当前摘要（自动派生）', '',
    `- 来源指纹：${report.sourceFingerprint}；本地记录，未查询平台。`,
    '- 此区块可重建；区块外手写内容可能是历史资料，不自动构成当前授权。行动前重跑 oma resume 核对。',
    `- 当前：${text(path.basename(report.cwd))} | ${text(f.round)} | ${text(f.expId)} | ${text(f.stage)}`,
    `- 任务：${text(f.taskId)}；本地训练终态：${text(f.terminal?.status)}；通知时间：${text(f.terminal?.notifiedAt)}`,
    `- 需求版本：${text(f.goalRevision)}；协议：${text(f.protocolRef)}；比较基线：${text(f.baselineRef)}`,
    `- 权限（loop / monitor / evaluation / retry）：${JSON.stringify(report.control)}`,
    `- 暂停说明（loop.json）：${text(report.pointer?.pauseReason)}`,
    `- 恢复结论：${text(report.verdict)}；${text(report.verdictReason)}`];
  for (const row of f.ledger) lines.push(`- 账本：${text(row.source)} → ${text(row.outcome)}；不派生总体成功。`);
  lines.push('- 分层判定（来自 results.json 的登记声明，不是本命令独立验收）：');
  for (const [layer, title] of Object.entries(LAYERS)) {
    const a = f.assessment[layer];
    lines.push(`  - ${title}：${text(a.status)}；范围：${text(a.scope)}；证据：${a.evidence.map(text).join('、') || '没有'}`);
  }
  for (const o of report.orphans) lines.push(`- 待处理 ${text(o.expId)}：${text(o.disposition.label)}`);
  for (const a of report.arbitration) lines.push(`- 来源差异：${text(a.reason)}`);
  for (const note of f.notes) lines.push(`- 未知项：${text(note)}`);
  return lines.join('\n') + '\n';
}

function managedText(before, body) {
  const old = before || '';
  const starts = old.split(START).length - 1, ends = old.split(END).length - 1;
  if (starts !== ends || starts > 1 || (starts && old.indexOf(END) < old.indexOf(START))) throw Error('Malformed OMA summary markers; preserve file and reconcile manually.');
  const block = `${START}\n${body}${END}`;
  return starts ? old.slice(0, old.indexOf(START)) + block + old.slice(old.indexOf(END) + END.length)
    : block + '\n\n' + old;
}

function writeSummaries(cwd, report, expectedFingerprint) {
  if (report.verdict === 'manual') throw Error('Manual recovery: summaries were not written.');
  if (inputFingerprint(cwd) !== expectedFingerprint) throw Error('Source facts changed; rescan before writing summaries.');
  const files = [path.join(cwd, 'README.md'), path.join(OMA.dir(cwd), 'RESUME.md')];
  const body = renderSummary(report);
  const before = files.map(f => fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null);
  const after = before.map(value => managedText(value, body)); // validate both before any write
  files.forEach((file, i) => updateText(file, old => {
    if (old !== before[i] || inputFingerprint(cwd) !== expectedFingerprint) throw Error('Summary or source changed; rescan before writing.');
    return after[i];
  }));
  return files.map(file => path.relative(cwd, file));
}

module.exports = { inputFingerprint, currentFacts, renderSummary, managedText, writeSummaries };
