'use strict';

/**
 * oma decision — decision_log 安全写入器（RECOVERY_TESTPLAN §8.3 的实现）
 *
 * csv 真源的所有写入收口到本命令，机器强制：
 *   1. 追加语义（register）：fs.appendFileSync，绝不整体重写
 *   2. 写前重读 + 新鲜度守卫（backfill）：读→改→写之间盘面变化则放弃（0914 覆写事故的机器防线）
 *   3. lint 硬门：register/backfill 两阶段，先写临时文件过 lint，通过才落盘
 *
 * 用法：
 *   oma decision register --card <卡名> --file <row.json>          # S4 登记
 *   oma decision backfill  --card <卡名> --exp-ref <id> \
 *                          --outcome <档位> [--file <fields.json>]  # S8 回填
 *
 * row.json 字段: date/exp_ref/change/source/adopted/prediction/note（outcome 默认"待定"）
 * fields.json 字段: note（整段替换）或 note_append（追加"；"连接）+ 可改 adopted
 */

const fs   = require('fs');
const os   = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { OMA, pkgRoot, exists } = require('../utils/paths');
const { roundFor, roundLabel } = require('../utils/execution');
const { trainingAdmission } = require('../utils/admission');
const { header, ok, warn, fail, info, blank, log, color } = require('../utils/print');

const DEFAULT_HEADER = ['date', 'exp_ref', 'change', 'source', 'adopted', 'prediction', 'outcome', 'note'];

function findLedger(cwd, card) {
  const dir = path.join(OMA.dir(cwd), 'cards', card);
  if (!exists(dir)) return null;
  const files = fs.readdirSync(dir).filter((f) => f.startsWith('decision_log') && f.endsWith('.csv'));
  if (!files.length) return null;
  return path.join(dir, files[0]);
}

function csvField(v) {
  return `"${String(v ?? '').replace(/"/g, '""')}"`;
}

function parseCsvLine(line) {
  const out = []; let cur = '', inQ = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQ) {
      if (ch === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else inQ = false; }
      else cur += ch;
    } else if (ch === '"') inQ = true;
    else if (ch === ',') { out.push(cur); cur = ''; }
    else cur += ch;
  }
  out.push(cur);
  return out;
}

// lint 临时副本（写真源前先过机器门）；返回 true=通过
function lintTemp(csvPath, tempContent, stage) {
  const lint = path.join(pkgRoot(), 'tools', 'decision_log_lint.py');
  if (!exists(lint)) { fail('lint 缺失', 'tools/decision_log_lint.py 不存在——拒绝写入（宁可不写，不可不检）'); return false; }
  const tmp = path.join(os.tmpdir(), `oma_lint_${Date.now()}.csv`);
  fs.writeFileSync(tmp, tempContent, 'utf8');
  try {
    for (const py of ['python', 'python3']) {
      try {
        execFileSync(py, [lint, tmp, '--stage', stage], { encoding: 'utf8', timeout: 30000 });
        return true; // exit 0
      } catch (e) {
        if (e.code === 'ENOENT') continue;
        if (typeof e.status === 'number' && e.status !== 0) {
          const out = ((e.stdout || '') + (e.stderr || '')).trim();
          out.split('\n').slice(0, 4).forEach((l) => info('lint', l));
          return false; // lint 判拒绝
        }
        fail('lint 异常', e.message); return false;
      }
    }
    fail('python 不可用', 'lint 无法执行——拒绝写入'); return false;
  } finally {
    try { fs.unlinkSync(tmp); } catch { /* 忽略 */ }
  }
}

// 新鲜度守卫：读→改→写之间盘面被并发修改则放弃（0914 机器防线）
function guardedWrite(csvPath, expected, next) {
  const current = fs.readFileSync(csvPath, 'utf8');
  if (current !== expected) {
    fail('并发写冲突', '写入前盘面已变化（另一写入者）——放弃本次写入，请重读后重试（写前重读纪律）');
    return false;
  }
  fs.writeFileSync(csvPath, next, 'utf8');
  return true;
}

async function decision({ cwd = process.cwd(), sub, card, file, expRef, outcome, dataJson } = {}) {
  header('oma decision — decision_log 安全写入');
  blank();

  if (!card) { fail('缺少 --card', '任务卡名必填'); process.exitCode = 1; return; }

  // --file - consumes stdin once, including when creating a new ledger.
  let input = {};
  if (file && dataJson != null) throw Error('Use only one of --file or --data');
  if (file) {
    if (file !== '-' && !exists(file)) { fail('输入文件不存在', file); process.exitCode = 1; return; }
    if (file === '-' && process.stdin.isTTY) throw Error('--file - requires piped JSON input');
    input = JSON.parse(fs.readFileSync(file === '-' ? 0 : file, 'utf8').replace(/^\uFEFF/, ''));
  } else if (dataJson != null) {
    input = JSON.parse(dataJson);
  }
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw Error('Decision input must be a JSON object');

  let row, admission;
  if (sub === 'register') {
    row = {
      date: input.date, exp_ref: input.exp_ref, change: input.change,
      source: input.source || 'AI', adopted: input.adopted || 'yes',
      prediction: input.prediction, outcome: input.outcome || '待定', note: input.note || '',
    };
    for (const k of ['date', 'exp_ref', 'change', 'prediction']) {
      if (!row[k] || !String(row[k]).trim()) {
        fail('字段缺失', `${k} 为空——无预测不提案（S2 门），拒绝登记`);
        process.exitCode = 1; return;
      }
    }
    admission = trainingAdmission(cwd, row.exp_ref, { phase: 'register' });
    if (!admission.canTrain) {
      fail('训练准入未通过', admission.reasons.join('; '));
      process.exitCode = 1; return;
    }
  }

  let csvPath = findLedger(cwd, card);
  if (!csvPath) {
    if (sub === 'register') {
      // 开新账本：.oma/cards/<card>/decision_log_<card>.csv
      const dir = path.join(OMA.dir(cwd), 'cards', card);
      fs.mkdirSync(dir, { recursive: true });
      const p = path.join(dir, `decision_log_${card}.csv`);
      fs.writeFileSync(p, DEFAULT_HEADER.join(',') + '\n', 'utf8');
      info('新建账本', path.relative(cwd, p));
      csvPath = p;
    } else {
      fail('账本不存在', `.oma/cards/${card}/ 下无 decision_log_*.csv（register 可自动建）`);
      process.exitCode = 1; return;
    }
  }
  info('账本', path.relative(cwd, csvPath));

  const before = fs.readFileSync(csvPath, 'utf8');          // 写前重读（唯一读基线）
  const lines = before.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const headerFields = parseCsvLine(lines[0] || DEFAULT_HEADER.join(','));

  if (sub === 'register') {
    const line = headerFields.map((h) => csvField(row[h])).join(',');
    const candidate = before.endsWith('\n') || before === '' ? before + line + '\n' : before + '\n' + line + '\n';
    if (!lintTemp(csvPath, candidate, 'register')) {
      fail('lint 拒绝', 'S4 登记未落盘（register 门）');
      process.exitCode = 1; return;
    }
    const freshAdmission = trainingAdmission(cwd, row.exp_ref, { phase: 'register' });
    if (!freshAdmission.canTrain || freshAdmission.inputFingerprint !== admission.inputFingerprint) {
      fail('训练准入已失效', '配置 / 源码 / 闭环证据或权限变化，请重新 preflight');
      process.exitCode = 1; return;
    }
    // 追加语义 + 新鲜度守卫（重读后 append）
    const current = fs.readFileSync(csvPath, 'utf8');
    if (current !== before) { fail('并发写冲突', '盘面已变化——放弃写入，请重读重试'); process.exitCode = 1; return; }
    fs.appendFileSync(csvPath, line + '\n', 'utf8');
    const after = fs.readFileSync(csvPath, 'utf8');
    const afterLines = after.split(/\r?\n/).filter((l) => l.trim());
    ok('已登记', `${roundLabel(roundFor(cwd, row.exp_ref))} | 第 ${afterLines.length - 1} 行 exp_ref=${row.exp_ref}（append + lint register 门通过）`);
    return;
  }

  if (sub === 'backfill') {
    if (!expRef) { fail('缺少 --exp-ref', '回填须指定行'); process.exitCode = 1; return; }
    const fields = input;
    const newOutcome = outcome || fields.outcome;
    if (!newOutcome) { fail('缺少 --outcome', '回填须给终判档位（收束语义分级见 SPEC §6-8）'); process.exitCode = 1; return; }
    // 找最后一行匹配 exp_ref
    let hitIdx = -1;
    for (let i = lines.length - 1; i >= 1; i--) {
      const f = parseCsvLine(lines[i]);
      const expIdx = headerFields.indexOf('exp_ref');
      if (f[expIdx] === expRef) { hitIdx = i; break; }
    }
    if (hitIdx === -1) { fail('未找到行', `exp_ref=${expRef} 不在账本`); process.exitCode = 1; return; }

    const f = parseCsvLine(lines[hitIdx]);
    const set = (name, v) => { const i = headerFields.indexOf(name); if (i >= 0) f[i] = v; };
    set('outcome', newOutcome);
    if (fields.adopted) set('adopted', fields.adopted);
    if (typeof fields.note === 'string') {
      set('note', fields.note);
    } else if (typeof fields.note_append === 'string' && fields.note_append.trim()) {
      const ni = headerFields.indexOf('note');
      f[ni] = `${f[ni]}；${fields.note_append.trim()}`;
    }
    lines[hitIdx] = headerFields.map((h, ci) => csvField(f[ci])).join(',');

    const candidate = lines.join('\n') + '\n';
    if (!lintTemp(csvPath, candidate, 'backfill')) {
      fail('lint 拒绝', 'S8 回填未落盘（backfill 门）');
      process.exitCode = 1; return;
    }
    if (!guardedWrite(csvPath, before, candidate)) { process.exitCode = 1; return; }
    ok('已回填', `${roundLabel(roundFor(cwd, expRef))} | exp_ref=${expRef} → outcome=${newOutcome}（行级替换 + lint backfill 门通过）`);
    return;
  }

  fail('未知子命令', '用法: oma decision register|backfill（见 oma help decision）');
  process.exitCode = 1;
}

module.exports = { decision };
