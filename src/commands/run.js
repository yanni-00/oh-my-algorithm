'use strict';

const fs = require('fs');
const path = require('path');
const execution = require('../utils/execution');
const { trainingAdmission } = require('../utils/admission');

function acquireWatcher(file) {
  try {
    const fd = fs.openSync(file, 'wx');
    fs.writeFileSync(fd, String(process.pid));
    fs.closeSync(fd);
    return true;
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    const pid = Number(fs.readFileSync(file, 'utf8'));
    if (!Number.isSafeInteger(pid) || pid <= 0) throw Error('Invalid watcher lock; inspect it before recovery.');
    try { process.kill(pid, 0); return false; }
    catch (e) {
      if (e.code !== 'ESRCH') return false;
      fs.unlinkSync(file);
      return acquireWatcher(file);
    }
  }
}

async function watch({ cwd, expRef, taskId, interval = 300, once = false,
  queryTask = execution.queryTask, emit = console.log, sleep } = {}) {
  if (!Number.isFinite(interval) || interval <= 0) throw Error('Interval must be a positive number of seconds');
  let ctx = execution.experiment(cwd, expRef, taskId);
  if (!ctx.config.gmTaskId) throw Error('Experiment has no cloud task binding');
  if (!execution.controlState(ctx.loop).monitor) throw Error('Monitoring is paused; no platform query was made.');
  const boundTask = ctx.config.gmTaskId;
  const lock = path.join(ctx.dir, '.watch.pid');
  if (!acquireWatcher(lock)) {
    emit(execution.runLabel(ctx, '已有看护，未重复启动'));
    return { duplicate: true };
  }
  let cancelled = false, timer, wake;
  const cancel = () => { cancelled = true; clearTimeout(timer); if (wake) wake(); };
  const wait = sleep || (() => new Promise(resolve => { wake = resolve; timer = setTimeout(resolve, interval * 1000); }));
  process.once('SIGINT', cancel);
  process.once('SIGTERM', cancel);
  let failures = 0, previous = null;
  try {
    while (!cancelled) {
      ctx = execution.experiment(cwd, ctx.expRef, boundTask);
      if (!execution.controlState(ctx.loop).monitor) {
        emit(execution.runLabel(ctx, '看护已暂停；云训练未操作'));
        return { paused: true };
      }
      const saved = execution.terminalFor(ctx.config);
      if (saved) {
        if (!saved.notifiedAt) emit(execution.runLabel(ctx, `TRAINING_TERMINAL ${execution.STATUS_NAMES[saved.status]}；待向用户通知，不是行为验收结果`));
        return execution.executionStatus(ctx);
      }
      const q = await queryTask(boundTask, ctx.config.execution?.account);
      if (!q.ok || (!execution.ACTIVE.has(q.status) && !execution.TERMINAL.has(q.status))) {
        failures++;
        if (once || failures >= 3) throw Error('Monitoring observation failed; training state remains unknown, no terminal outcome recorded.');
      } else {
        failures = 0;
        if (execution.TERMINAL.has(q.status)) {
          execution.observeTerminal(ctx, q.status); // Persist before printing a notification request.
          ctx = execution.experiment(cwd, ctx.expRef, boundTask);
          emit(execution.runLabel(ctx, `TRAINING_TERMINAL ${execution.STATUS_NAMES[q.status]}；先通知用户，再记录 notified`));
          return execution.executionStatus(ctx);
        }
        if (q.status !== previous) emit(execution.runLabel(ctx, `${execution.STATUS_NAMES[q.status]}；非终态`));
        previous = q.status;
      }
      if (once) return execution.executionStatus(ctx);
      await wait();
    }
    return { monitoringStopped: true, cloudTaskUnchanged: true };
  } finally {
    clearTimeout(timer);
    process.removeListener('SIGINT', cancel);
    process.removeListener('SIGTERM', cancel);
    if (fs.existsSync(lock) && fs.readFileSync(lock, 'utf8') === String(process.pid)) fs.unlinkSync(lock);
  }
}

async function run({ cwd = process.cwd(), sub = 'status', expRef, taskId, scope = 'loop', reason, note, file,
  interval = 300, once = false, json = false } = {}) {
  let result;
  if (sub === 'preflight') {
    result = trainingAdmission(cwd, expRef);
    if (!result.canTrain) process.exitCode = 1;
    if (!json) console.log(JSON.stringify(result, null, 2));
  } else if (sub === 'bind-account') {
    result = trainingAdmission(cwd, expRef, { allowUnbound: true });
    if (!result.canTrain || !result.resource?.selectedAccount) throw Error('No eligible account to bind: ' + result.reasons.join('; '));
    const ctx = execution.experiment(cwd, result.exp_id);
    if (ctx.config.gmTaskId) throw Error('A created task keeps its original account; do not rebind it');
    const before = JSON.stringify(ctx.config);
    execution.updateObject(ctx.configPath, config => {
      if (JSON.stringify(config) !== before) throw Error('Config changed before account binding');
      const fresh = trainingAdmission(cwd, result.exp_id, { allowUnbound: true });
      if (!fresh.canTrain || fresh.inputFingerprint !== result.inputFingerprint) throw Error('Admission changed before account binding');
      return { ...config, execution: { ...config.execution, account: result.resource.selectedAccount } };
    });
    result = trainingAdmission(cwd, result.exp_id);
    if (!result.canTrain) throw Error('Account was bound, but admission changed; refresh before create/run');
    if (!json) console.log(JSON.stringify(result.resource.selectedAccount));
  } else if (sub === 'pause' || sub === 'resume') {
    const loop = execution.setControl(cwd, scope, sub === 'pause', reason);
    result = { scope, control: execution.controlState(loop), cloudTaskUnchanged: true };
    if (!json) console.log(`${path.basename(cwd)} | ${execution.roundLabel(execution.roundFor(cwd, loop.exp_id))} | ${sub} ${scope}；云训练未操作`);
  } else if (sub === 'watch') {
    if (file) {
      // External handoff consumes saved evidence without restarting monitoring.
      const ctx = execution.experiment(cwd, expRef, taskId);
      const observation = execution.parseTaskInfo(execution.readObject(path.resolve(cwd, file)));
      if (observation.taskId !== ctx.config.gmTaskId) throw Error('Saved observation must identify the bound task');
      execution.observeTerminal(ctx, observation.status);
      result = execution.executionStatus(execution.experiment(cwd, ctx.expRef, taskId));
      if (!json && result.notificationRequired) console.log(execution.runLabel(ctx, 'TRAINING_TERMINAL 已保存外部观察，待实际通知'));
    } else result = await watch({ cwd, expRef, taskId, interval, once, emit: json ? () => {} : console.log });
  } else {
    if (!['status', 'notified', 'verify'].includes(sub)) throw Error('Unknown run action; use oma help run');
    const ctx = execution.experiment(cwd, expRef, taskId);
    if (sub === 'notified') execution.markNotified(ctx, note);
    if (sub === 'verify') {
      if (!file) throw Error('Provide --file with the framework checkpoint inspection report');
      const report = execution.readObject(path.resolve(cwd, file));
      execution.verifyDelivery(ctx, report.checkpointInspection || report);
    }
    result = execution.executionStatus(execution.experiment(cwd, ctx.expRef, taskId));
    if (!json) console.log(execution.runLabel(ctx, JSON.stringify(result)));
  }
  if (json) console.log(JSON.stringify(result, null, 2));
  return result;
}

module.exports = { run, watch };
