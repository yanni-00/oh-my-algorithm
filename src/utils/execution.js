'use strict';

// Shared local execution contract. Runtime facts remain scoped to an experiment;
// this module never starts, stops or retries a cloud task.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
const { OMA } = require('./paths');
const { platformEnvironment } = require('./resources');

const STATUS_NAMES = { 1: 'created', 2: 'pending', 3: 'running', 4: 'deploying', 5: 'finished', 6: 'failed', 7: 'stopped' };
const ACTIVE = new Set(['1', '2', '3', '4']);
const TERMINAL = new Set(['5', '6', '7']);
const CONTROL_FIELDS = { loop: 'loopPaused', monitor: 'monitoringEnabled', evaluation: 'automaticEvaluation', retry: 'automaticRetryEnabled' };

function readObject(file, optional = false) {
  if (optional && !fs.existsSync(file)) return {};
  return parseObject(fs.readFileSync(file, 'utf8'), file);
}

function parseObject(text, file) {
  const value = JSON.parse(text.replace(/^\uFEFF/, ''));
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error(`Expected JSON object: ${file}`);
  return value;
}

function updateText(file, update) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const lock = `${file}.lock`;
  const fd = fs.openSync(lock, 'wx');
  const temp = `${file}.${crypto.randomUUID()}.tmp`;
  try {
    const before = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
    const next = update(before);
    if (next !== before) {
      if (typeof next !== 'string') throw Error('Updated file content must be text');
      fs.writeFileSync(temp, next);
      const current = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
      if (current !== before) throw Error('Local state changed during update; retry from the current record.');
      fs.renameSync(temp, file);
    }
    return next;
  } finally {
    if (fs.existsSync(temp)) fs.unlinkSync(temp);
    fs.closeSync(fd);
    fs.unlinkSync(lock);
  }
}

function updateObject(file, update) {
  let result;
  updateText(file, before => {
    const old = before == null ? {} : parseObject(before, file);
    result = update(old);
    return JSON.stringify(old) === JSON.stringify(result) ? before : JSON.stringify(result, null, 2) + '\n';
  });
  return result;
}

function controlState(loop = {}) {
  const scopes = Object.keys(CONTROL_FIELDS);
  if (Object.hasOwn(loop, 'pausedScopes')) {
    if (!Array.isArray(loop.pausedScopes) || loop.pausedScopes.some(s => !scopes.includes(s)) ||
        new Set(loop.pausedScopes).size !== loop.pausedScopes.length) throw Error('Invalid pausedScopes');
    return Object.fromEntries(scopes.map(s => [s, !loop.pausedScopes.includes(s)]));
  }
  // Legacy flags are read only when no canonical scope list exists.
  for (const field of Object.values(CONTROL_FIELDS)) {
    if (loop[field] != null && typeof loop[field] !== 'boolean') throw Error(`Invalid execution permission: ${field}`);
  }
  const paused = loop.loopPaused ?? /^paused(?:_|$)/i.test(loop.status || '');
  return { loop: !paused, monitor: loop.monitoringEnabled !== false,
    evaluation: !paused && loop.automaticEvaluation !== false,
    retry: !paused && loop.automaticRetryEnabled !== false };
}

function setControl(cwd, scope, paused, reason) {
  if (!Object.hasOwn(CONTROL_FIELDS, scope)) throw Error('Scope must be loop, monitor, evaluation or retry. Cloud cancellation is a separate explicitly authorized platform operation.');
  return updateObject(path.join(OMA.dir(cwd), 'loop.json'), old => {
    const current = controlState(old);
    const holds = new Set(Object.keys(current).filter(s => !current[s]));
    if (paused) {
      holds.add(scope);
      if (scope === 'loop') { holds.add('evaluation'); holds.add('retry'); }
    } else holds.delete(scope); // Resume only this scope; independent holds survive.
    const pausedScopes = Object.keys(CONTROL_FIELDS).filter(s => holds.has(s));
    if (JSON.stringify(old.pausedScopes) === JSON.stringify(pausedScopes)) return old;
    const next = { ...old, pausedScopes, updated_at: new Date().toISOString() };
    // Normalize the edited instance instead of keeping two writable permission systems.
    for (const field of Object.values(CONTROL_FIELDS)) delete next[field];
    if (reason) next.pauseReason = reason;
    return next;
  });
}

function identifier(value, kind) {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]+$/.test(value)) throw Error(`Invalid ${kind}`);
  return value;
}

function experiment(cwd, expRef, taskId) {
  const loop = readObject(path.join(OMA.dir(cwd), 'loop.json'), true);
  if (!expRef && taskId) {
    identifier(taskId, 'task ID');
    const dir = OMA.experiments(cwd);
    const matches = fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true })
      .filter(e => e.isDirectory() && fs.existsSync(path.join(dir, e.name, 'config.json')))
      .filter(e => readObject(path.join(dir, e.name, 'config.json')).gmTaskId === taskId) : [];
    if (matches.length !== 1) throw Error('Task must bind to exactly one experiment config; provide --exp-ref.');
    expRef = matches[0].name;
  }
  expRef = identifier(expRef || loop.exp_id, 'experiment ID');
  const dir = path.join(OMA.experiments(cwd), expRef);
  const configPath = path.join(dir, 'config.json');
  const config = readObject(configPath);
  if ((config.exp_id && config.exp_id !== expRef) || (config.expId && config.expId !== expRef)) throw Error('Experiment/config identity mismatch');
  if (taskId && config.gmTaskId !== taskId) throw Error('Task/config identity mismatch');
  return { cwd, expRef, dir, configPath, config, loop };
}

function roundNumber(value) {
  if (Number.isSafeInteger(value) && value > 0) return value;
  const match = typeof value === 'string' && /^r([1-9]\d*)$/.exec(value);
  return match && Number.isSafeInteger(Number(match[1])) ? Number(match[1]) : null;
}

function roundFor(cwd, expRef, entry = {}) {
  if (typeof expRef !== 'string' || !/^[A-Za-z0-9_-]+$/.test(expRef)) return null;
  const cfgFile = path.join(OMA.experiments(cwd), String(expRef), 'config.json');
  const cfg = fs.existsSync(cfgFile) ? readObject(cfgFile) : {};
  const loop = readObject(path.join(OMA.dir(cwd), 'loop.json'), true);
  const values = [entry.round, cfg.round, loop.exp_id === expRef ? loop.round : null].filter(v => v != null);
  const numbers = values.map(roundNumber);
  return numbers.length && numbers.every(n => n && n === numbers[0]) ? numbers[0] : null;
}

function roundLabel(number) {
  return number ? `r${number}（第 ${number} 轮）` : '轮次未知';
}

function runLabel(ctx, state) {
  return `${path.basename(ctx.cwd)} | ${roundLabel(roundFor(ctx.cwd, ctx.expRef))} | ${ctx.config.phase || ctx.loop.stage || 'train'} | ${state} | ${ctx.expRef}`;
}

function parseTaskInfo(j) {
  const d = j.data || j;
  const status = d.taskStatus ?? d.task_status ?? d.taskBaseInfo?.taskStatus;
  return { status: status == null ? null : String(status),
    taskId: d.taskId ?? d.task_id ?? d.taskBaseInfo?.taskId ?? null,
    startTime: d.startTime ?? d.taskBaseInfo?.startTime ?? null };
}

function queryTask(taskId, account) {
  identifier(taskId, 'task ID');
  let env;
  try { env = platformEnvironment(account); }
  catch (error) { return { ok: false, reason: error.message }; }
  try {
    const options = { encoding: 'utf8', timeout: 30000, windowsHide: true, env };
    const out = process.platform === 'win32'
      ? execFileSync('cmd.exe', ['/d', '/s', '/c', 'flux', 'task', 'info', '--task-id', taskId], options)
      : execFileSync('flux', ['task', 'info', '--task-id', taskId], options);
    const observation = parseTaskInfo(JSON.parse(out));
    if (observation.taskId && observation.taskId !== taskId) return { ok: false, reason: 'Platform task identity mismatch' };
    return { ok: true, ...observation };
  } catch (error) {
    if (error.status === 3) return { ok: true, status: 'notfound', startTime: null };
    return { ok: false, reason: error.code === 'ENOENT' ? 'flux CLI 不可用' : `查询失败 (exit ${error.status ?? '?'})` };
  }
}

function terminalFor(config) {
  const t = config.execution?.terminal;
  return t && t.taskId === config.gmTaskId && TERMINAL.has(String(t.status)) ? t : null;
}

function observeTerminal(ctx, status) {
  identifier(ctx.config.gmTaskId, 'task ID');
  if (!TERMINAL.has(String(status))) throw Error('Only platform statuses 5/6/7 are terminal; query failures are not training outcomes.');
  return updateObject(ctx.configPath, old => {
    if (old.gmTaskId !== ctx.config.gmTaskId) throw Error('Task binding changed during observation');
    const current = terminalFor(old);
    if (current) {
      if (String(current.status) !== String(status)) throw Error('Conflicting terminal observations; reconcile evidence before continuing.');
      return old;
    }
    return { ...old, execution: { ...old.execution, terminal: {
      taskId: old.gmTaskId, status: String(status), observedAt: new Date().toISOString(), notifiedAt: null,
    } } };
  });
}

function markNotified(ctx, note) {
  if (!note?.trim()) throw Error('Provide --note with the actual sent-message reference or description; recording this is not message delivery.');
  return updateObject(ctx.configPath, old => {
    if (old.gmTaskId !== ctx.config.gmTaskId) throw Error('Task binding changed');
    const terminal = terminalFor(old);
    if (!terminal) throw Error('No bound terminal observation to acknowledge');
    if (terminal.notifiedAt) return old;
    return { ...old, execution: { ...old.execution, terminal: { ...terminal, notifiedAt: new Date().toISOString(), notificationRef: note.trim() } } };
  });
}

function checkDelivery(ctx, inspection) {
  const expected = ctx.config.checkpoint;
  if (!expected || !Number.isSafeInteger(expected.expectedIteration) || expected.expectedIteration < 0) throw Error('Register checkpoint.expectedIteration before final delivery verification.');
  if (inspection.taskId !== ctx.config.gmTaskId || !inspection.taskId) throw Error('Checkpoint source task mismatch');
  if (inspection.iteration !== expected.expectedIteration) throw Error('Checkpoint is not the registered final iteration');
  if (inspection.loaded !== true || inspection.finite !== true) throw Error('Framework adapter must confirm actual loading and tensor finiteness');
  if (typeof inspection.path !== 'string' || !/^[a-f0-9]{64}$/i.test(inspection.sha256 || '')) throw Error('Checkpoint path and inspected SHA256 are required');
  const checkpointPath = fs.realpathSync(path.resolve(ctx.dir, inspection.path));
  const relative = path.relative(fs.realpathSync(ctx.dir), checkpointPath);
  if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) throw Error('Delivered checkpoint must reside inside this experiment directory');
  const bytes = fs.readFileSync(checkpointPath);
  const sha256 = crypto.createHash('sha256').update(bytes).digest('hex');
  if (!bytes.length || sha256 !== inspection.sha256.toLowerCase()) throw Error('Downloaded checkpoint differs from inspected bytes');
  if (expected.parent) {
    if (!/^[a-f0-9]{64}$/i.test(expected.parent.sha256 || '')) throw Error('Registered parent SHA256 is invalid');
    if (!Number.isSafeInteger(expected.parent.iteration) || expected.parent.iteration < 0) throw Error('Register the actual parent saved iteration');
    if (inspection.parentSha256?.toLowerCase() !== expected.parent.sha256.toLowerCase()) throw Error('Parent checkpoint provenance mismatch');
    if (sha256 === expected.parent.sha256.toLowerCase()) throw Error('Only the unchanged parent checkpoint was delivered');
    if (expected.parent.iteration != null && !(inspection.iteration > expected.parent.iteration)) throw Error('Saved iteration did not advance beyond parent');
    for (const counter of ['optimizerStep', 'normalizerCount']) {
      if (expected.parent[counter] != null) {
        if (!Number.isFinite(expected.parent[counter]) || expected.parent[counter] < 0) throw Error(`Invalid registered ${counter}`);
        if (!Number.isFinite(inspection[counter]) || inspection[counter] <= expected.parent[counter]) throw Error(`${counter} did not advance beyond registered parent`);
      }
    }
  }
  return { ...inspection, path: relative, sha256, bytes: bytes.length };
}

function verifyDelivery(ctx, inspection) {
  const checked = checkDelivery(ctx, inspection);
  return updateObject(ctx.configPath, old => {
    if (old.gmTaskId !== ctx.config.gmTaskId || JSON.stringify(old.checkpoint) !== JSON.stringify(ctx.config.checkpoint)) throw Error('Task/checkpoint registration changed');
    const previous = old.execution?.delivery;
    if (previous && JSON.stringify({ ...previous, verifiedAt: undefined }) === JSON.stringify({ ...checked, verifiedAt: undefined })) return old;
    return { ...old, execution: { ...old.execution, delivery: { ...checked, verifiedAt: new Date().toISOString() } } };
  });
}

function executionStatus(ctx) {
  const control = controlState(ctx.loop);
  const terminal = terminalFor(ctx.config);
  let delivery = false, deliveryError = null;
  if (ctx.config.execution?.delivery) {
    try { checkDelivery(ctx, ctx.config.execution.delivery); delivery = true; }
    catch (e) { deliveryError = e.message; }
  }
  return { expId: ctx.expRef, taskId: ctx.config.gmTaskId || null,
    round: roundLabel(roundFor(ctx.cwd, ctx.expRef)), control, terminal,
    notificationRequired: !!terminal && !terminal.notifiedAt,
    deliveryVerified: delivery, deliveryError,
    canEvaluate: control.evaluation && terminal?.status === '5' && !!terminal.notifiedAt && delivery,
  };
}

module.exports = { STATUS_NAMES, ACTIVE, TERMINAL, readObject, updateObject, updateText, controlState, setControl,
  experiment, roundFor, roundLabel, runLabel, parseTaskInfo, queryTask, terminalFor, observeTerminal,
  markNotified, checkDelivery, verifyDelivery, executionStatus };
