'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');
const { auditInstallation, distribution } = require('../src/utils/installation');
const { trainingAdmission, contractDigest, RUNTIME_CHECKS, CHECKS } = require('../src/utils/admission');
const { executionPlanDigest, platformEnvironment } = require('../src/utils/resources');
const base = path.resolve(__dirname, '..'), entry = path.join(base, 'bin/oma.js');
const write = (p, v) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, typeof v === 'string' ? v : JSON.stringify(v)); };
const hash = v => crypto.createHash('sha256').update(v).digest('hex');
const cli = (cwd, args) => spawnSync(process.execPath, [entry, ...args, '--cwd', cwd, '--no-color'], { encoding: 'utf8', timeout: 30000 });
function temp(t) {
  const root = path.resolve(process.env.OMA_TEST_ROOT || os.tmpdir());
  fs.mkdirSync(root, { recursive: true });
  const cwd = fs.mkdtempSync(path.join(root, 'oma-admission-'));
  t.after(() => { assert.equal(path.dirname(cwd), root); fs.rmSync(cwd, { recursive: true, force: true }); });
  return cwd;
}
function fixture(t) {
  const cwd = temp(t), setup = cli(cwd, ['setup']);
  assert.equal(setup.status, 0, setup.stdout + setup.stderr);
  const id = 'exp-20990101-002', previous = 'exp-20990101-001';
  const dir = path.join(cwd, '.oma/experiments', id), priorDir = path.join(cwd, '.oma/experiments', previous);
  const pin = (p, data) => { write(path.join(cwd, p), data); return { path: p, sha256: hash(typeof data === 'string' ? data : JSON.stringify(data)) }; };
  const basis = pin('.oma/requirements.md', 'Synthetic owner: simulation-only research scope');
  const source = pin('runtime.py', 'Synthetic runtime fixture, not an actual robotics run');
  const evidence = pin('.oma/observed-resource.json', 'Synthetic allocation/quote snapshot');
  const pipeline = { sources: [source], environment: 'synthetic exact environment/SDK', assets: 'synthetic pinned assets', entry: 'synthetic entry', normalization: 'synthetic enabled and saved', delivery: 'synthetic SDK directory/download', rollout: 'synthetic feedback rollout' };
  pipeline.bindings={environment:['/environment'],assets:['/data/version'],entry:['/execution/plan/command/0'],normalization:['/model/normalize'],delivery:['/execution/plan/output'],rollout:['/execution/plan/replay']};
  const cfg = { exp_id: id, round: 'r2', gmTaskId: null, hyperparameters: { updates: 8 }, environment:{image:'synthetic',version:'v1'}, data:{version:'synthetic-asset'},model:{normalize:true},
    deployment: { target: 'simulation_only', scope: 'synthetic research only', basis },
    execution: { stage: 'probe', pipeline, plan: { provider: 'local', command: ['synthetic-runner'], output:'synthetic-sdk-path',replay:'synthetic-replay', updates: 8 },
      probe: { scope: 'minimal integration', limit_ref: '/hyperparameters/updates', success_criteria: 'download/load/feedback', failure_action: 'repair and repeat probe; never promote on smoke alone' },
      resource: { mode: 'local', scope: 'synthetic assigned local capacity', evidence: [evidence] } } };
  const save = () => { cfg.execution.resource.plan_sha256 = executionPlanDigest(cfg, contractDigest);
    for (const candidate of cfg.execution.resource.candidates || []) { candidate.plan_sha256=cfg.execution.resource.plan_sha256;candidate.request_check='passed'; }
    write(path.join(dir, 'config.json'), cfg); };
  const inspect = () => trainingAdmission(cwd, id);
  write(path.join(cwd, '.oma/loop.json'), { exp_id: id }); save();
  function proof() {
    const pipelineSha256=inspect().pipelineSha256;
    const prior = structuredClone(cfg);
    prior.exp_id = previous; prior.gmTaskId = 'TASK_MINIMAL';
    prior.execution.terminal = { taskId: 'TASK_MINIMAL', status: '5' };
    write(path.join(priorDir, 'config.json'), prior);
    const model = pin(`.oma/experiments/${previous}/model.pt`, 'Synthetic checkpoint bytes, loader represented by fixture');
    const trace = pin(`.oma/experiments/${previous}/trace.csv`, 'Synthetic actual-chain trace fixture');
    const results = { exp_id: previous, gmTaskId: 'TASK_MINIMAL', checkpointInspection: { taskId: 'TASK_MINIMAL', path: 'model.pt', sha256: model.sha256, iteration: 7, loaded: true, finite: true },
      assessment: { training: { status: 'passed' }, readiness: { status: 'passed', runtime: { mode: 'end_to_end', scope: 'synthetic framework chain only', pipeline_sha256: pipelineSha256, checks: Object.fromEntries(RUNTIME_CHECKS.map(k => [k, 'passed'])), evidence: [trace] } } } };
    const saveProof = () => { write(path.join(priorDir, 'config.json'), prior); write(path.join(priorDir, 'results.json'), results); };
    cfg.execution.stage = 'formal'; cfg.execution.readiness_ref = `.oma/experiments/${previous}/results.json#/assessment/readiness`;
    saveProof(); save(); return { prior, results, saveProof };
  }
  function metered() {
    const account = (id) => ({ id, profile: id, keyEnv: `TEST_KEY_${id.toUpperCase()}`, baseUrl: 'https://synthetic.invalid/api' });
    const observation = (id, balance, reserved = 0) => ({ account: account(id), balance, reserved, unit: 'fixture_units', observed_at: '2020-01-01T00:00:00Z', valid_until: '2099-01-01T00:00:00Z', evidence: [evidence] });
    cfg.execution.plan.provider = 'gradmotion';
    cfg.execution.plan.request = { startScript: 'synthetic-runner --updates=8', projectId: 'SYNTHETIC_PROJECT' };
    delete cfg.execution.plan.command;
    cfg.execution.pipeline.bindings.entry=['/execution/plan/request/startScript'];
    cfg.execution.resource = { mode: 'metered', required: { amount: 100, unit: 'fixture_units', evidence: [evidence] }, candidates: [observation('a', 99), observation('b', 140, 30)] };
    save(); return { account, observation };
  }
  return { cwd, id, cfg, dir, priorDir, pin, save, inspect, proof, metered };
}

test('all platforms share rendering/audit; mutable state and explicit overlays survive tooling upgrades', t => {
  const cwd = temp(t);
  for (const platform of ['codex', 'meta-agent', 'cursor', 'claude-code']) {
    const project = path.join(cwd, platform); fs.mkdirSync(project);
    write(path.join(project, 'overlay.md'), 'Owner custom instruction');
    let r = cli(project, ['setup', '-p', platform, '--overlay', 'overlay.md']);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.equal(auditInstallation(project).status, 'passed');
    write(path.join(project, '.oma/requirements.md'), 'Owner live goal');
    write(path.join(project, '.oma/memory.md'), 'Owner experience');
    write(path.join(project, '.oma/loop.json'), { pausedScopes: ['loop'] });
    const configFile = path.join(project, '.oma/config.json'), config = JSON.parse(fs.readFileSync(configFile));
    config.ownerSetting = 'preserve'; write(configFile, config);
    const asset = [...distribution(platform).assets.keys()].find(p => p.endsWith('/train/SKILL.md'));
    if (platform === 'cursor' || platform === 'claude-code') assert.match(fs.readFileSync(path.join(project, asset), 'utf8'), /^---\nname: oma-train\ndescription: /);
    fs.appendFileSync(path.join(project, asset), '\nlocal tooling change');
    r = cli(project, ['setup', '-p', platform]); assert.equal(r.status, 1);
    assert.equal(auditInstallation(project).status, 'failed');
    r = cli(project, ['setup', '-p', platform, '--force']); assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.equal(auditInstallation(project).status, 'passed');
    assert.equal(fs.readFileSync(path.join(project, '.oma/requirements.md'), 'utf8'), 'Owner live goal');
    assert.equal(fs.readFileSync(path.join(project, '.oma/memory.md'), 'utf8'), 'Owner experience');
    assert.equal(JSON.parse(fs.readFileSync(configFile)).ownerSetting, 'preserve');
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(project, '.oma/loop.json'))).pausedScopes, ['loop']);
    const guide = platform === 'cursor' ? '.cursor/rules/oma-core.mdc' : platform === 'claude-code' ? 'CLAUDE.md' : platform === 'meta-agent' ? 'AGENT.md' : 'AGENTS.md';
    assert.match(fs.readFileSync(path.join(project, guide), 'utf8'), /Owner custom instruction/);
    assert.equal(cli(project, ['doctor', '--installation', '--json']).status, 0);
  }
});

test('same version number cannot hide changed runtime code or missing installed references', t => {
  const f = fixture(t), copy = path.join(temp(t), 'package');
  fs.mkdirSync(copy);
  for (const name of ['AGENTS.md','package.json','bin','src','skills','templates','configs','tools']) fs.cpSync(path.join(base,name),path.join(copy,name),{recursive:true});
  fs.appendFileSync(path.join(copy,'src/commands/run.js'),'\n// changed CLI fixture\n');
  assert.equal(auditInstallation(f.cwd, { root: copy }).status, 'failed');
  fs.unlinkSync(path.join(f.cwd,'.oma/skills/train/execution.md'));
  assert.equal(f.inspect().canTrain,false);
});

test('bootstrap is bounded; formal execution needs actual same-pipeline training/delivery/load/rollout proof', t => {
  const f=fixture(t);
  assert.equal(f.inspect().canTrain,true,JSON.stringify(f.inspect()));
  f.cfg.gmTaskId='TASK_NOT_LOCAL';f.save();assert.equal(f.inspect().canTrain,false);f.cfg.gmTaskId=null;f.save();
  f.cfg.hyperparameters.updates=0;f.save();assert.equal(f.inspect().canTrain,false);
  f.cfg.hyperparameters.updates=8;f.cfg.execution.stage='formal';f.save();assert.equal(f.inspect().canTrain,false);
  const p=f.proof();assert.equal(f.inspect().canTrain,true,JSON.stringify(f.inspect()));
  p.results.assessment.readiness.runtime.mode='static_parity';p.saveProof();assert.equal(f.inspect().canTrain,false);
  p.results.assessment.readiness.runtime.mode='end_to_end';p.results.assessment.readiness.runtime.checks.normalization='unknown';p.saveProof();assert.equal(f.inspect().canTrain,false);
  p.results.assessment.readiness.runtime.checks.normalization='passed';p.prior.execution.terminal.status='3';p.saveProof();assert.equal(f.inspect().canTrain,false);
});

test('runtime or evidence changes invalidate closure; ordinary optimizer tuning reuses the pipeline', t => {
  const f=fixture(t),p=f.proof();
  f.cfg.hyperparameters.learning_rate=0.002;f.save();assert.equal(f.inspect().canTrain,true);
  f.cfg.environment.version='v2';f.save();assert.equal(f.inspect().canTrain,false); // actual field changed, prose unchanged
  f.cfg.environment.version='v1';f.save();assert.equal(f.inspect().canTrain,true);
  f.cfg.execution.pipeline.environment='different image/SDK';f.save();assert.equal(f.inspect().canTrain,false);
  f.cfg.execution.pipeline.environment=p.prior.execution.pipeline.environment;f.save();
  fs.writeFileSync(path.join(f.priorDir,'trace.csv'),'replacement trace');assert.equal(f.inspect().canTrain,false);
});

test('deployment and runtime closure reuse one source results file and both must pass before formal launch', t => {
  const f=fixture(t);
  const contract={ sources:[{...f.pin('train.py','synthetic training source'),role:'training'},{...f.pin('control.cpp','synthetic deployment source'),role:'deployment'}],
    observations:[{name:'joints',audience:'actor',source:'sensor',semantics:'synthetic ordered joints',conditions:'synthetic calibrated sample'}],
    pipeline:Object.fromEntries(CHECKS.filter(k=>k!=='observations').map(k=>[k,'synthetic '+k])) };
  f.cfg.deployment={...f.cfg.deployment,target:'deployment',stage:'probe',contract,probe:f.cfg.execution.probe};
  f.save();const p=f.proof();
  f.cfg.deployment.stage='formal';f.cfg.deployment.proof_ref=`.oma/experiments/exp-20990101-001/results.json#/assessment/readiness/deployment`;
  const digest=contractDigest(contract),ready=p.results.assessment.readiness;
  ready.deployment={mode:'deployment_closed_loop',scope:'synthetic actual-control-chain fixture',contract_sha256:digest,checks:Object.fromEntries(CHECKS.map(k=>[k,'passed'])),evidence:ready.runtime.evidence};
  delete f.cfg.execution.readiness_ref; // derive readiness from the existing deployment reference
  f.save();p.saveProof();assert.equal(f.inspect().canTrain,true,JSON.stringify(f.inspect()));
  ready.deployment.checks.guards='failed';p.saveProof();assert.equal(f.inspect().canTrain,false);
});

test('account choice deducts reservations, binds before launch, and stays attached to the original task', t => {
  const f=fixture(t);f.metered();
  let r=f.inspect();assert.equal(r.canTrain,false);assert.equal(r.resource.selectedAccount.id,'b');
  const bound=cli(f.cwd,['run','bind-account','--exp-ref',f.id,'--json']);assert.equal(bound.status,0,bound.stdout+bound.stderr);
  f.cfg=JSON.parse(fs.readFileSync(path.join(f.dir,'config.json'))); // independent from fixture closure
  assert.equal(trainingAdmission(f.cwd,f.id).canTrain,true);
  const actual=JSON.parse(fs.readFileSync(path.join(f.dir,'config.json')));actual.gmTaskId='TASK_BOUND';
  actual.execution.resource.candidates[1].balance=1;actual.execution.resource.candidates[0].balance=1000;
  write(path.join(f.dir,'config.json'),actual);
  assert.equal(trainingAdmission(f.cwd,f.id).canTrain,false);
  assert.equal(cli(f.cwd,['run','bind-account','--exp-ref',f.id]).status,1);
});

test('unknown, stale, wrong-unit or changed-plan resource observations never mean sufficient', t => {
  const f=fixture(t);f.metered();
  f.cfg.execution.account=f.cfg.execution.resource.candidates[1].account;f.save();assert.equal(f.inspect().canTrain,true);
  f.cfg.execution.resource.candidates[1].reserved=null;f.save();assert.equal(f.inspect().canTrain,false);
  f.cfg.execution.resource.candidates[1].reserved=30;f.cfg.execution.resource.candidates[1].valid_until='2020-01-02T00:00:00Z';f.save();assert.equal(f.inspect().canTrain,false);
  f.cfg.execution.resource.candidates[1].valid_until='2099-01-01T00:00:00Z';f.cfg.execution.resource.required.unit='other';f.save();assert.equal(f.inspect().canTrain,false);
  f.cfg.execution.resource.required.unit='fixture_units';f.save();f.cfg.hyperparameters.updates=9;write(path.join(f.dir,'config.json'),f.cfg);
  assert.match(f.inspect().reasons[0],/quote missing\/stale/);
  f.save();f.cfg.execution.resource.candidates[1].request_check='unknown';write(path.join(f.dir,'config.json'),f.cfg);assert.equal(f.inspect().canTrain,false);
});

test('platform environment uses a dedicated credential reference without changing parent login or falling back', () => {
  const a={id:'a',profile:'a',keyEnv:'TEST_KEY_A',baseUrl:'https://synthetic.invalid/api'};
  const env={FLUX_API_KEY:'wrong-global',FLUX_PROFILE:'wrong',FLUX_BASE_URL:'https://wrong.invalid',TEST_KEY_A:'synthetic-secret'};
  const before=JSON.stringify(env),child=platformEnvironment(a,env);
  assert.equal(child.FLUX_API_KEY,'synthetic-secret');assert.equal(child.FLUX_PROFILE,'a');assert.equal(child.FLUX_BASE_URL,a.baseUrl);
  assert.equal(JSON.stringify(env),before);
  assert.throws(()=>platformEnvironment(a,{FLUX_API_KEY:'wrong-global'}),/no global fallback/);
  assert.throws(()=>platformEnvironment({...a,api_key:'not-allowed'},env),/public references only/);
});

test('task query refuses missing bindings and passes the bound environment to the existing platform adapter', () => {
  const script=`const assert=require('node:assert/strict'),cp=require('node:child_process');let calls=0;
    cp.execFileSync=(command,args,options)=>{calls++;assert.equal(options.env.FLUX_PROFILE,'a');assert.equal(options.env.FLUX_API_KEY,'synthetic-secret');return JSON.stringify({taskId:'TASK_TEST',taskStatus:3});};
    const {queryTask}=require(${JSON.stringify(path.join(base,'src/utils/execution'))});
    assert.equal(queryTask('TASK_TEST').ok,false);assert.equal(calls,0);
    assert.equal(queryTask('TASK_TEST',{id:'a',profile:'a',keyEnv:'TEST_KEY_A',baseUrl:'https://synthetic.invalid/api'}).ok,true);assert.equal(calls,1);`;
  const r=spawnSync(process.execPath,['-e',script],{encoding:'utf8',env:{...process.env,TEST_KEY_A:'synthetic-secret'}});
  assert.equal(r.status,0,r.stdout+r.stderr);
});
