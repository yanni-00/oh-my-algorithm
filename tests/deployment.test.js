'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');
const { trainingAdmission, contractDigest, CHECKS } = require('../src/utils/admission');
const entry = path.resolve(__dirname, '../bin/oma.js');
const hash = v => crypto.createHash('sha256').update(v).digest('hex');
const write = (p, v) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, typeof v === 'string' ? v : JSON.stringify(v)); };
function fixture(t) {
  const root = path.resolve(process.env.OMA_TEST_ROOT || os.tmpdir());
  fs.mkdirSync(root, { recursive: true });
  const cwd = fs.mkdtempSync(path.join(root, 'oma-deployment-'));
  t.after(() => { assert.equal(path.dirname(cwd), root); fs.rmSync(cwd, { recursive: true, force: true }); });
  const id = 'exp-20990101-002', previous = 'exp-20990101-001';
  const dir = path.join(cwd, '.oma/experiments', id), oldDir = path.join(cwd, '.oma/experiments', previous);
  const pin = (p, v) => { write(path.join(cwd, p), v); return { path: p, sha256: hash(typeof v === 'string' ? v : JSON.stringify(v)) }; };
  const basis = pin('.oma/requirements.md', 'Owner fixture scope: deploy this policy using the supplied sensor/control implementation');
  const contract = {
    sources: [
      { ...pin('training/observations.py', 'synthetic sensor-based training inputs'), role: 'training' },
      { ...pin('deployment/control.cpp', 'synthetic observation/target/guard implementation'), role: 'deployment' },
    ],
    observations: [
      { name: 'joint_state', audience: 'actor', source: 'sensor', semantics: 'ordered joint angles/rates with explicit units/frame', conditions: 'calibrated, finite, synchronized samples; tested dropout branch' },
      { name: 'root_state', audience: 'privileged', source: 'simulation', semantics: 'critic/reward/metric state only', conditions: 'never enters deployment actor' },
    ],
    pipeline: Object.fromEntries(CHECKS.filter(k => k !== 'observations').map(k => [k, `actual ${k} contract, matched training/deployment semantics and validity domain`])),
  };
  const cfg = { exp_id: id, round: 'r2', phase: 'train', gmTaskId: null, hyperparameters: { updates: 8, learning_rate: 0.001 },
    deployment: { target: 'deployment', basis, stage: 'probe', contract,
      probe: { scope: 'test unresolved estimator/control interface', limit_ref: '/hyperparameters/updates', success_criteria: 'native input audit and real-weight deployment feedback', failure_action: 'record actual failure and repair; do not promote to formal training' } } };
  const save = () => write(path.join(dir, 'config.json'), cfg);
  write(path.join(cwd, '.oma/loop.json'), { exp_id: id }); save();
  function proof() {
    const oldConfig = structuredClone(cfg);
    oldConfig.exp_id = previous; oldConfig.gmTaskId = 'TASK_PROBE';
    oldConfig.deployment.stage = 'probe';
    write(path.join(oldDir, 'config.json'), oldConfig);
    const evidence = pin(`.oma/experiments/${previous}/closed-loop.csv`, 'synthetic dynamic evidence, not a real robotics validation');
    const model = pin(`.oma/experiments/${previous}/model.pt`, 'synthetic loaded checkpoint; framework adapter mocked');
    const r = { exp_id: previous, gmTaskId: 'TASK_PROBE', checkpointInspection: { taskId: 'TASK_PROBE', path: 'model.pt', sha256: model.sha256, iteration: 7, loaded: true, finite: true },
      assessment: { readiness: { status: 'passed', deployment: { mode: 'deployment_closed_loop', scope: 'synthetic sensor-to-target feedback with guards', contract_sha256: contractDigest(contract), checks: Object.fromEntries(CHECKS.map(k => [k, 'passed'])), evidence: [evidence] } } } };
    const saveProof = () => write(path.join(oldDir, 'results.json'), r);
    saveProof();
    cfg.deployment.stage = 'formal'; cfg.deployment.proof_ref = `.oma/experiments/${previous}/results.json#/assessment/readiness/deployment`; save();
    return { r, oldConfig, saveProof };
  }
  const cli = (args, input) => spawnSync(process.execPath, [entry, ...args, '--cwd', cwd, '--no-color'], { encoding: 'utf8', input });
  const row = { date: '20990101', exp_ref: id, change: 'synthetic change', prediction: 'synthetic frozen multidimensional gate' };
  return { cwd, id, previous, dir, oldDir, cfg, contract, basis, save, pin, proof, cli, row, inspect: () => trainingAdmission(cwd, id, { phase: 'register' }) };
}

test('unknown scope blocks registration before ledger creation, without side effects or advisory bypass', t => {
  const f = fixture(t);
  delete f.cfg.deployment; f.save();
  write(path.join(f.cwd, '.oma/standalone.json'), { stage: 'train' });
  const before = fs.readFileSync(path.join(f.dir, 'config.json'), 'utf8');
  const r = f.cli(['decision', 'register', '--card', 'test', '--file', '-'], JSON.stringify(f.row));
  assert.equal(r.status, 1); assert.match(r.stdout, /Declare deployment.target/);
  assert.equal(fs.existsSync(path.join(f.cwd, '.oma/cards')), false);
  assert.equal(fs.readFileSync(path.join(f.dir, 'config.json'), 'utf8'), before);
  assert.equal(f.cli(['run', 'preflight', '--exp-ref', f.id, '--json']).status, 1);
});

test('simulation-only research needs explicit sourced scope and grants no deployment success', t => {
  const f = fixture(t);
  f.cfg.deployment = { target: 'simulation_only', basis: f.basis, scope: 'explicit research comparison with truth actor, no deployment claim' }; f.save();
  assert.equal(f.inspect().stage, 'simulation_only');
  assert.equal(f.cli(['decision', 'register', '--card', 'test', '--file', '-'], JSON.stringify(f.row)).status, 0);
  delete f.cfg.deployment.scope; f.save(); assert.equal(f.inspect().canTrain, false);
  f.cfg.deployment.scope = 'research'; f.cfg.deployment.basis.sha256 = '0'.repeat(64); f.save(); assert.equal(f.inspect().canTrain, false);
});

test('bounded deployment probe permits privileged critic truth but refuses simulator actor inputs or unbounded execution', t => {
  const f = fixture(t);
  const r = f.cli(['run', 'preflight', '--json']);
  assert.equal(r.status, 1, r.stderr); assert.equal(JSON.parse(r.stdout).canTrain, false); // Launch additionally needs installation/runtime/resource checks.
  assert.equal(f.inspect().stage, 'probe');
  f.contract.observations[0].source = 'simulation'; f.save(); assert.match(f.inspect().reasons[0], /Actor .*simulation truth/);
  f.contract.observations[0].source = 'estimator'; f.save(); assert.equal(f.inspect().canTrain, true);
  delete f.cfg.deployment.probe; f.save(); assert.equal(f.inspect().canTrain, false);
  f.cfg.deployment.probe = { scope: 'test', success_criteria: 'test', failure_action: 'repair', limit_ref: '/hyperparameters/updates' };
  for (const v of [null, 0, -1, '8']) { f.cfg.hyperparameters.updates = v; f.save(); assert.equal(f.inspect().canTrain, false); }
});

test('formal training refuses absent, static/parity-only, failed or wrong-contract closure', t => {
  const f = fixture(t);
  f.cfg.deployment.stage = 'formal'; f.save(); assert.equal(f.inspect().canTrain, false);
  const p = f.proof(); assert.equal(f.inspect().canTrain, true);
  const d = p.r.assessment.readiness.deployment;
  d.mode = 'static_parity'; p.saveProof(); assert.equal(f.inspect().canTrain, false);
  d.mode = 'deployment_closed_loop'; d.checks.guards = 'unknown'; p.saveProof(); assert.equal(f.inspect().canTrain, false);
  d.checks.guards = 'passed'; d.contract_sha256 = '0'.repeat(64); p.saveProof(); assert.equal(f.inspect().canTrain, false);
});

test('formal proof binds source task, actual checkpoint bytes and non-parent model', t => {
  const f = fixture(t), p = f.proof();
  p.r.checkpointInspection.taskId = 'WRONG'; p.saveProof(); assert.equal(f.inspect().canTrain, false);
  p.r.checkpointInspection.taskId = 'TASK_PROBE'; p.saveProof();
  write(path.join(f.oldDir, 'model.pt'), 'replacement bytes'); assert.equal(f.inspect().canTrain, false);
  write(path.join(f.oldDir, 'model.pt'), 'synthetic loaded checkpoint; framework adapter mocked');
  p.oldConfig.checkpoint = { parent: { sha256: p.r.checkpointInspection.sha256 } }; write(path.join(f.oldDir, 'config.json'), p.oldConfig);
  assert.match(f.inspect().reasons[0], /unchanged parent/);
  delete p.oldConfig.checkpoint; p.oldConfig.gmTaskId = 'WRONG'; write(path.join(f.oldDir, 'config.json'), p.oldConfig); assert.equal(f.inspect().canTrain, false);
});

test('existing verified delivery is reused without copying the checkpoint inspection into results', t => {
  const f = fixture(t), p = f.proof();
  p.oldConfig.execution = { delivery: p.r.checkpointInspection };
  delete p.r.checkpointInspection;
  write(path.join(f.oldDir, 'config.json'), p.oldConfig); p.saveProof();
  assert.equal(f.inspect().canTrain, true);
});

test('unloaded, empty or escaped model/evidence cannot support formal admission', t => {
  const f = fixture(t), p = f.proof();
  p.r.checkpointInspection.loaded = false; p.saveProof(); assert.equal(f.inspect().canTrain, false);
  p.r.checkpointInspection.loaded = true;
  p.r.checkpointInspection.sha256 = hash(''); write(path.join(f.oldDir, 'model.pt'), ''); p.saveProof(); assert.equal(f.inspect().canTrain, false);
  p.r.checkpointInspection.sha256 = hash('synthetic loaded checkpoint; framework adapter mocked');
  write(path.join(f.oldDir, 'model.pt'), 'synthetic loaded checkpoint; framework adapter mocked');
  p.r.assessment.readiness.deployment.evidence = [{ path: '../../../../outside.csv', sha256: '0'.repeat(64) }]; p.saveProof();
  assert.match(f.inspect().reasons[0], /leaves workspace/);
});

test('unchanged contracts reuse proof across ordinary tuning; source/evidence/contract changes invalidate it', t => {
  const f = fixture(t); f.proof();
  const expected = f.inspect().contractSha256;
  f.cfg.hyperparameters.learning_rate = 0.002; f.cfg.deployment.contract = { ref: `.oma/experiments/${f.previous}/config.json#/deployment/contract` }; f.save();
  assert.equal(f.inspect().canTrain, true); assert.equal(f.inspect().contractSha256, expected);
  write(path.join(f.cwd, 'deployment/control.cpp'), 'changed rate limiter'); assert.match(f.inspect().reasons[0], /Stale source/);
  f.cfg.deployment.contract = structuredClone(f.contract); f.cfg.deployment.contract.sources[1].sha256 = hash('changed rate limiter'); f.save();
  assert.equal(f.inspect().canTrain, false); // new source hash is a new contract; old model is not proof
  write(path.join(f.cwd, 'deployment/control.cpp'), 'synthetic observation/target/guard implementation'); f.cfg.deployment.contract = f.contract; f.save();
  write(path.join(f.oldDir, 'closed-loop.csv'), 'replaced evidence'); assert.equal(f.inspect().canTrain, false);
});

test('explicit external code sources work, while escaped evidence, links and incomplete pipelines fail', t => {
  const f = fixture(t), external = fixture(t);
  const file = path.join(external.cwd, 'runtime.cpp'); write(file, 'external supplied deployment source');
  f.contract.sources[1] = { path: file, role: 'deployment', sha256: hash('external supplied deployment source') }; f.save();
  assert.equal(f.inspect().canTrain, true);
  delete f.contract.pipeline.action; f.save(); assert.equal(f.inspect().canTrain, false);
  f.contract.pipeline.action = 'actual limited targets'; f.save();
  const link = path.join(f.cwd, 'linked'); fs.symlinkSync(external.cwd, link, process.platform === 'win32' ? 'junction' : 'dir');
  f.contract.sources[1].path = path.join(link, 'runtime.cpp'); f.save(); assert.match(f.inspect().reasons[0], /Link\/junction/);
});

test('paused loops block preflight; legacy backfill and terminal collection stay available', t => {
  const f = fixture(t);
  assert.equal(f.cli(['decision', 'register', '--card', 'test', '--file', '-'], JSON.stringify(f.row)).status, 0);
  delete f.cfg.deployment; f.cfg.gmTaskId = 'TASK_LEGACY'; f.save();
  write(path.join(f.cwd, '.oma/loop.json'), { exp_id: f.id, pausedScopes: ['loop'] });
  assert.equal(f.inspect().canTrain, false);
  assert.equal(f.cli(['decision', 'backfill', '--card', 'test', '--exp-ref', f.id, '--outcome', '未达标', '--data', '{"note":"synthetic actual interruption"}']).status, 0);
  assert.equal(f.cli(['run', 'status', '--exp-ref', f.id, '--json']).status, 0);
});

test('source/config changes during registration lint abort the append', t => {
  const f = fixture(t);
  const script = `const cp=require('child_process'),fs=require('fs');
    cp.execFileSync=()=>{ const p=process.argv[2],c=JSON.parse(fs.readFileSync(p));c.hyperparameters.updates++;fs.writeFileSync(p,JSON.stringify(c));return ''; };
    require(${JSON.stringify(path.resolve(__dirname, '../src/commands/decision'))}).decision({cwd:process.argv[1],sub:'register',card:'test',dataJson:process.argv[3]});`;
  const r = spawnSync(process.execPath, ['-e', script, f.cwd, path.join(f.dir, 'config.json'), JSON.stringify(f.row)], { encoding: 'utf8' });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.equal(fs.readFileSync(path.join(f.cwd, '.oma/cards/test/decision_log_test.csv'), 'utf8').trim().split('\n').length, 1);
});
