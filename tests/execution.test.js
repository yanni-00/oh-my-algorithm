'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');
const execution = require('../src/utils/execution');
const { watch } = require('../src/commands/run');

const root = process.env.OMA_TEST_ROOT || os.tmpdir();
fs.mkdirSync(root, { recursive: true });
const entry = path.resolve(__dirname, '../bin/oma.js');
const hash = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const write = (file, value) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(value)); };
function fixture() {
  const cwd = fs.mkdtempSync(path.join(root, 'oma-execution-'));
  const expRef = 'exp-20990101-001';
  const dir = path.join(cwd, '.oma/experiments', expRef);
  const cfg = { exp_id: expRef, round: 'r7', phase: 'train', gmTaskId: 'TASK_TEST', checkpoint: { expectedIteration: 20 } };
  const basis = 'Synthetic fixture: simulation-only execution tests, no deployment claim';
  fs.mkdirSync(path.join(cwd, '.oma'), { recursive: true });
  fs.writeFileSync(path.join(cwd, '.oma/requirements.md'), basis);
  cfg.deployment = { target: 'simulation_only', scope: 'synthetic execution tests', basis: { path: '.oma/requirements.md', sha256: hash(basis) } };
  write(path.join(dir, 'config.json'), cfg);
  write(path.join(cwd, '.oma/loop.json'), { exp_id: expRef, round: 'r7', lap: 1, stage: 'train' });
  return { cwd, expRef, dir, ctx: () => execution.experiment(cwd, expRef) };
}
function cli(f, args) {
  const result = spawnSync(process.execPath, [entry, ...args, '--cwd', f.cwd, '--no-color'], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  return result.stdout;
}
function inspection(f, changes = {}) {
  const file = path.join(f.dir, 'model_20.pt');
  fs.writeFileSync(file, 'synthetic checkpoint bytes; loading is represented by the test adapter');
  return { taskId: 'TASK_TEST', path: 'model_20.pt', iteration: 20, sha256: hash(fs.readFileSync(file)), loaded: true, finite: true, ...changes };
}

test('pause/resume scope changes no task binding and preserves independent holds', () => {
  const f = fixture();
  const configBefore = fs.readFileSync(f.ctx().configPath, 'utf8');
  execution.setControl(f.cwd, 'monitor', true);
  execution.setControl(f.cwd, 'loop', true);
  assert.deepEqual(execution.controlState(f.ctx().loop), { loop: false, monitor: false, evaluation: false, retry: false });
  execution.setControl(f.cwd, 'loop', false);
  assert.deepEqual(execution.controlState(f.ctx().loop), { loop: true, monitor: false, evaluation: false, retry: false });
  execution.setControl(f.cwd, 'evaluation', false);
  assert.equal(execution.controlState(f.ctx().loop).evaluation, true);
  assert.equal(fs.readFileSync(f.ctx().configPath, 'utf8'), configBefore);
  const before = fs.readFileSync(path.join(f.cwd, '.oma/loop.json'), 'utf8');
  execution.setControl(f.cwd, 'loop', false);
  assert.equal(fs.readFileSync(path.join(f.cwd, '.oma/loop.json'), 'utf8'), before);
  assert.throws(() => execution.setControl(f.cwd, 'training', true), /separate/);
  assert.equal(execution.controlState({ pausedAt: 'historical' }).loop, true);
  assert.equal(execution.controlState({ status: 'paused_by_owner' }).loop, false);
  assert.throws(() => execution.controlState({ loopPaused: 'false' }), /Invalid/);
  assert.throws(() => execution.controlState({ pausedScopes: ['unknown'] }), /Invalid/);
  assert.throws(() => execution.controlState({ pausedScopes: null }), /Invalid/);
  const override = fixture();
  execution.setControl(override.cwd, 'loop', true);
  execution.setControl(override.cwd, 'evaluation', false);
  assert.equal(execution.controlState(override.ctx().loop).loop, false);
  assert.equal(execution.controlState(override.ctx().loop).evaluation, true);
});

test('paused loop refuses registration before creating a ledger, but preserves authorized backfill', () => {
  const f = fixture();
  const ledger = path.join(f.cwd, '.oma/cards/test/decision_log_test.csv');
  const row = { date: '20990101', exp_ref: f.expRef, change: 'test change', prediction: 'frozen test gate', note: 'synthetic metrics.csv' };
  const args = ['decision', 'register', '--card', 'test', '--data', JSON.stringify(row)];
  execution.setControl(f.cwd, 'loop', true);
  const refused = spawnSync(process.execPath, [entry, ...args, '--cwd', f.cwd, '--no-color'], { encoding: 'utf8' });
  assert.equal(refused.status, 1, refused.stdout + refused.stderr);
  assert.equal(fs.existsSync(ledger), false);
  execution.setControl(f.cwd, 'loop', false);
  assert.match(cli(f, args), /r7（第 7 轮）/);
  const before = fs.readFileSync(ledger, 'utf8');
  execution.setControl(f.cwd, 'loop', true);
  const again = spawnSync(process.execPath, [entry, ...args, '--cwd', f.cwd], { encoding: 'utf8' });
  assert.equal(again.status, 1);
  assert.equal(fs.readFileSync(ledger, 'utf8'), before);
  assert.match(cli(f, ['decision', 'backfill', '--card', 'test', '--exp-ref', f.expRef, '--outcome', '未达标', '--data', JSON.stringify({ note: 'synthetic metrics.csv: gate failed' })]), /r7（第 7 轮）/);
  assert.match(fs.readFileSync(ledger, 'utf8'), /未达标/);
  const broken = fixture();
  write(path.join(broken.cwd, '.oma/loop.json'), { pausedScopes: null });
  const invalid = spawnSync(process.execPath, [entry, ...args, '--cwd', broken.cwd], { encoding: 'utf8' });
  assert.equal(invalid.status, 1);
  assert.equal(fs.existsSync(path.join(broken.cwd, '.oma/cards/test')), false);
});

test('paused monitoring makes zero queries; pausing during a watch prevents the next query', async () => {
  const f = fixture();
  execution.setControl(f.cwd, 'monitor', true);
  let calls = 0;
  const queryTask = () => { calls++; return { ok: true, status: '3' }; };
  await assert.rejects(watch({ ...f, queryTask, emit: () => {} }), /paused/);
  assert.equal(calls, 0);
  execution.setControl(f.cwd, 'monitor', false);
  const result = await watch({ ...f, queryTask, emit: () => {}, sleep: async () => { execution.setControl(f.cwd, 'monitor', true); } });
  assert.equal(result.paused, true);
  assert.equal(calls, 1);
  assert.equal(execution.terminalFor(f.ctx().config), null);
  assert.equal(fs.existsSync(path.join(f.dir, '.watch.pid')), false);
});

test('queued/deploying states remain active; terminal is durable until actual notification acknowledgement', async () => {
  const f = fixture();
  const states = ['1', '2', '4', '3', '5'];
  const messages = [];
  let calls = 0;
  const result = await watch({ ...f, queryTask: () => ({ ok: true, status: states[calls++] }), sleep: async () => {}, emit: m => messages.push(m) });
  assert.equal(calls, states.length);
  assert.equal(result.notificationRequired, true);
  assert.equal(result.canEvaluate, false);
  assert.ok(messages.every(m => m.includes('r7（第 7 轮）')));
  const terminalBytes = fs.readFileSync(f.ctx().configPath, 'utf8');
  const repeated = [];
  await watch({ ...f, queryTask: () => { throw Error('must not re-query known terminal'); }, emit: m => repeated.push(m) });
  assert.equal(repeated.length, 1);
  assert.equal(fs.readFileSync(f.ctx().configPath, 'utf8'), terminalBytes);
  assert.throws(() => execution.markNotified(f.ctx(), ''), /actual sent-message/);
  execution.markNotified(f.ctx(), 'test adapter: actual message delivered');
  const ackBytes = fs.readFileSync(f.ctx().configPath, 'utf8');
  execution.markNotified(f.ctx(), 'same message');
  assert.equal(fs.readFileSync(f.ctx().configPath, 'utf8'), ackBytes);
  await watch({ ...f, queryTask: () => { throw Error('must not re-query'); }, emit: () => { throw Error('must not repeat acknowledged notice'); } });
});

test('query errors and unknown statuses do not become a training terminal; successes reset retry count', async () => {
  const f = fixture();
  await assert.rejects(watch({ ...f, once: true, queryTask: () => ({ ok: false }), emit: () => {} }), /unknown/);
  assert.equal(execution.terminalFor(f.ctx().config), null);
  await assert.rejects(watch({ ...f, once: true, queryTask: () => ({ ok: true, status: '99' }), emit: () => {} }), /unknown/);
  const replies = [{ ok: false }, { ok: true, status: '2' }, { ok: false }, { ok: true, status: '3' }, { ok: false }, { ok: true, status: '6' }];
  await watch({ ...f, queryTask: () => replies.shift(), sleep: async () => {}, emit: () => {} });
  assert.equal(execution.terminalFor(f.ctx().config).status, '6');
  assert.equal(execution.executionStatus(f.ctx()).canEvaluate, false);
});

test('duplicate watcher is rejected without a query', async () => {
  const f = fixture();
  fs.writeFileSync(path.join(f.dir, '.watch.pid'), String(process.pid));
  const result = await watch({ ...f, queryTask: () => { throw Error('duplicate must not query'); }, emit: () => {} });
  assert.equal(result.duplicate, true);
});

test('round labels use explicit mappings, never lap or date suffix; both trajectory schemas render', () => {
  const f = fixture();
  assert.equal(execution.roundFor(f.cwd, f.expRef), 7);
  assert.equal(execution.roundFor(f.cwd, 'exp-20990101-002', { lap: 18 }), null);
  const cfg = f.ctx().config;
  cfg.round = 'r8';
  write(f.ctx().configPath, cfg);
  assert.equal(execution.roundFor(f.cwd, f.expRef), null);
  cfg.round = 'r7'; write(f.ctx().configPath, cfg);
  const events = [
    { expId: f.expRef, ts: '2099-01-01T00:00:00Z', phase: 'train', event: 'started' },
    { exp_id: f.expRef, timestamp: '2099-01-01T00:00:01Z', phase: 'train', status: 'completed' },
  ];
  fs.writeFileSync(path.join(f.cwd, '.oma/trajectory.jsonl'), events.map(JSON.stringify).join('\n'));
  const log = cli(f, ['log']);
  assert.equal((log.match(/r7（第 7 轮）/g) || []).length, 2);
  assert.match(log, /2099-01-01/);
  assert.match(cli(f, ['status']), /r7（第 7 轮）/);
  const resumed = JSON.parse(cli(f, ['resume', '--no-query', '--json']));
  assert.equal(resumed.pointer.round, 'r7（第 7 轮）');
});

test('delivery rejects wrong task, early/parent-only models, missing actual load, changed bytes and escaped paths', () => {
  const f = fixture();
  const report = inspection(f);
  for (const [patch, error] of [
    [{ taskId: 'TASK_OTHER' }, /source task/], [{ iteration: 19 }, /final iteration/],
    [{ loaded: false }, /actual loading/], [{ finite: false }, /finiteness/],
    [{ sha256: '0'.repeat(64) }, /differs/],
  ]) assert.throws(() => execution.verifyDelivery(f.ctx(), { ...report, ...patch }), error);
  const outside = path.join(f.cwd, 'other-model.pt');
  fs.writeFileSync(outside, 'other task');
  assert.throws(() => execution.verifyDelivery(f.ctx(), { ...report, path: outside, sha256: hash('other task') }), /inside this experiment/);
  const cfg = f.ctx().config;
  cfg.checkpoint.parent = { sha256: report.sha256, iteration: 10 };
  write(f.ctx().configPath, cfg);
  assert.throws(() => execution.verifyDelivery(f.ctx(), { ...report, parentSha256: report.sha256 }), /unchanged parent/);
  cfg.checkpoint.parent = { sha256: hash('parent'), iteration: 10, optimizerStep: 100, normalizerCount: 200 };
  write(f.ctx().configPath, cfg);
  assert.throws(() => execution.verifyDelivery(f.ctx(), { ...report, parentSha256: hash('parent'), optimizerStep: 100, normalizerCount: 201 }), /optimizerStep/);
  execution.verifyDelivery(f.ctx(), { ...report, parentSha256: hash('parent'), optimizerStep: 101, normalizerCount: 201 });
  assert.equal(execution.executionStatus(f.ctx()).deliveryVerified, true);
});

test('evaluation requires finished + sent notification + verified bytes + permission; task rebinding invalidates prior evidence', () => {
  const f = fixture();
  const report = inspection(f);
  execution.observeTerminal(f.ctx(), '5');
  execution.verifyDelivery(f.ctx(), report);
  assert.equal(execution.executionStatus(f.ctx()).canEvaluate, false);
  execution.markNotified(f.ctx(), 'sent');
  assert.equal(execution.executionStatus(f.ctx()).canEvaluate, true);
  execution.setControl(f.cwd, 'evaluation', true);
  assert.equal(execution.executionStatus(f.ctx()).canEvaluate, false);
  execution.setControl(f.cwd, 'evaluation', false);
  fs.appendFileSync(path.join(f.dir, report.path), 'tamper');
  assert.equal(execution.executionStatus(f.ctx()).deliveryVerified, false);
  const cfg = f.ctx().config; cfg.gmTaskId = 'TASK_REBOUND'; write(f.ctx().configPath, cfg);
  assert.equal(execution.executionStatus(f.ctx()).terminal, null);
  assert.equal(execution.executionStatus(f.ctx()).canEvaluate, false);
  assert.throws(() => execution.markNotified(f.ctx(), 'sent'), /No bound terminal/);
});

test('offline recovery respects paused scopes and routes persisted terminal through notification and delivery gates', () => {
  const f = fixture();
  execution.setControl(f.cwd, 'loop', true);
  execution.setControl(f.cwd, 'monitor', true);
  const paused = JSON.parse(cli(f, ['resume', '--no-query', '--json', '--apply']));
  assert.equal(paused.verdict, 'paused');
  assert.equal(paused.orphans[0].disposition.kind, 'held');
  execution.setControl(f.cwd, 'loop', false);
  execution.setControl(f.cwd, 'evaluation', false);
  execution.observeTerminal(f.ctx(), '5');
  assert.equal(JSON.parse(cli(f, ['resume', '--no-query', '--json'])).orphans[0].disposition.kind, 'notify');
  execution.markNotified(f.ctx(), 'sent');
  write(path.join(f.dir, 'results.json'), { checkpointInspection: {} });
  assert.equal(JSON.parse(cli(f, ['resume', '--no-query', '--json'])).orphans[0].disposition.kind, 'verify');
  execution.verifyDelivery(f.ctx(), inspection(f));
  assert.equal(JSON.parse(cli(f, ['resume', '--no-query', '--json'])).orphans[0].disposition.kind, 'collect');
});

test('fresh platform failure/stop observations request durable notification before failure routing', () => {
  const f = fixture();
  for (const status of ['5', '6', '7']) {
    const script = `const e=require(${JSON.stringify(path.resolve(__dirname, '../src/utils/execution'))});
      e.queryTask=()=>({ok:true,status:${JSON.stringify(status)}});
      require(${JSON.stringify(path.resolve(__dirname, '../src/commands/resume'))}).resume({cwd:process.argv[1],json:true});`;
    const result = spawnSync(process.execPath, ['-e', script, f.cwd], { encoding: 'utf8' });
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.equal(JSON.parse(result.stdout).orphans[0].disposition.kind, 'notify');
    assert.equal(execution.terminalFor(f.ctx().config), null); // scan stays read-only
  }
});

test('corrupt permissions refuse mutation or recovery instead of resetting to active', () => {
  const f = fixture();
  const file = path.join(f.cwd, '.oma/loop.json');
  fs.writeFileSync(file, '{broken');
  assert.throws(() => execution.setControl(f.cwd, 'loop', false));
  const result = spawnSync(process.execPath, [entry, 'resume', '--cwd', f.cwd, '--no-query', '--apply', '--json'], { encoding: 'utf8' });
  assert.equal(result.status, 1);
  assert.equal(JSON.parse(result.stdout).verdict, 'manual');
  assert.equal(fs.readFileSync(file, 'utf8'), '{broken');
});

test('legacy recovery still repairs pointers/mirrors idempotently while preserving the CSV and correct round', () => {
  const f = fixture();
  const ledger = path.join(f.cwd, '.oma/cards/TEST/decision_log_TEST.csv');
  const csv = 'date,exp_ref,change,source,adopted,prediction,outcome,note\n' +
    `20990101,${f.expRef},change,AI,yes,prediction,待定,note\n`;
  fs.mkdirSync(path.dirname(ledger), { recursive: true });
  fs.writeFileSync(ledger, csv);
  write(path.join(f.cwd, '.oma/loop.json'), { exp_id: 'exp-20990101-000', round: 'r6', lap: 1, stage: 'train' });
  fs.writeFileSync(path.join(f.cwd, '.oma/trajectory.jsonl'), '{broken\n');
  const before = fs.readFileSync(path.join(f.cwd, '.oma/loop.json'), 'utf8');
  const dry = JSON.parse(cli(f, ['resume', '--no-query', '--json']));
  assert.ok(dry.arbitration.some(x => x.to === f.expRef));
  assert.equal(fs.readFileSync(path.join(f.cwd, '.oma/loop.json'), 'utf8'), before);
  cli(f, ['resume', '--no-query', '--apply', '--json']);
  assert.equal(f.ctx().loop.exp_id, f.expRef);
  assert.equal(f.ctx().loop.round, 'r7');
  const first = fs.readFileSync(path.join(f.cwd, '.oma/loop.json'), 'utf8');
  cli(f, ['resume', '--no-query', '--apply', '--json']);
  assert.equal(fs.readFileSync(path.join(f.cwd, '.oma/loop.json'), 'utf8'), first);
  assert.equal(fs.readFileSync(ledger, 'utf8'), csv);
  assert.doesNotThrow(() => fs.readFileSync(path.join(f.cwd, '.oma/trajectory.jsonl'), 'utf8').trim().split('\n').forEach(JSON.parse));
});

test('offline external terminal handoff preserves paused monitoring and validates source task', () => {
  const f = fixture();
  execution.setControl(f.cwd, 'monitor', true);
  const snapshot = path.join(f.cwd, 'existing-task-info.json');
  write(snapshot, { data: { taskId: 'TASK_TEST', taskBaseInfo: { taskStatus: 5 } } });
  const result = JSON.parse(cli(f, ['run', 'watch', '--file', snapshot, '--json']));
  assert.equal(result.notificationRequired, true);
  assert.equal(result.control.monitor, false);
  write(snapshot, { taskId: 'TASK_OTHER', taskStatus: 5 });
  const before = fs.readFileSync(f.ctx().configPath, 'utf8');
  const rejected = spawnSync(process.execPath, [entry, 'run', 'watch', '--cwd', f.cwd, '--file', snapshot], { encoding: 'utf8' });
  assert.equal(rejected.status, 1);
  assert.equal(fs.readFileSync(f.ctx().configPath, 'utf8'), before);
});
