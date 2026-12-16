'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const { inputFingerprint, managedText, writeSummaries } = require('../src/utils/summary');
const { updateText } = require('../src/utils/execution');
const entry = path.resolve(__dirname, '../bin/oma.js');
const write = (p, value) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, JSON.stringify(value)); };
function fixture() {
  const root = process.env.OMA_TEST_ROOT || os.tmpdir();
  fs.mkdirSync(root, { recursive: true });
  const cwd = fs.mkdtempSync(path.join(root, 'oma-summary-'));
  const id = 'exp-20990101-001', dir = path.join(cwd, '.oma/experiments', id);
  write(path.join(dir, 'config.json'), { exp_id: id, round: 'r2', phase: 'train', gmTaskId: 'TASK_TEST' });
  write(path.join(cwd, '.oma/loop.json'), { exp_id: id, round: 'r2', stage: 'train', pausedScopes: ['loop', 'monitor', 'evaluation', 'retry'] });
  fs.writeFileSync(path.join(cwd, 'README.md'), '# USER README\nkeep custom prose\n');
  fs.writeFileSync(path.join(cwd, '.oma/RESUME.md'), '# USER HANDOFF\nkeep authorization source\n');
  const ledger = path.join(cwd, '.oma/cards/test/decision_log_test.csv');
  fs.mkdirSync(path.dirname(ledger), { recursive: true });
  fs.writeFileSync(ledger, `date,exp_ref,change,source,adopted,prediction,outcome,note\n20990101,${id},change,AI,yes,gate,命中,metrics.csv\n`);
  return { cwd, id, dir, ledger };
}
function cli(f, args, expected = 0) {
  const r = spawnSync(process.execPath, [entry, ...args, '--cwd', f.cwd, '--no-color'], { encoding: 'utf8' });
  assert.equal(r.status, expected, r.stdout + r.stderr);
  return JSON.parse(r.stdout);
}

test('summary refresh preserves handwritten content and permissions, stays offline and is idempotent', () => {
  const f = fixture();
  const before = inputFingerprint(f.cwd);
  const report = cli(f, ['resume', '--write-summary', '--json']);
  assert.equal(report.verdict, 'paused');
  assert.equal(report.current.round, 'r2（第 2 轮）');
  assert.equal(report.current.assessment.overall.status, 'unknown'); // ledger hit is not overall success
  const readme = fs.readFileSync(path.join(f.cwd, 'README.md'), 'utf8');
  const resume = fs.readFileSync(path.join(f.cwd, '.oma/RESUME.md'), 'utf8');
  assert.ok(readme.startsWith('<!-- OMA:CURRENT:START -->'));
  assert.ok(readme.endsWith('# USER README\nkeep custom prose\n'));
  assert.ok(resume.endsWith('# USER HANDOFF\nkeep authorization source\n'));
  assert.equal(readme.slice(0, readme.indexOf('<!-- OMA:CURRENT:END -->')), resume.slice(0, resume.indexOf('<!-- OMA:CURRENT:END -->')));
  assert.equal(inputFingerprint(f.cwd), before);
  cli(f, ['resume', '--write-summary', '--json']);
  assert.equal(fs.readFileSync(path.join(f.cwd, 'README.md'), 'utf8'), readme);
  // Direct API receives a query mock which must never be used by this mode.
  const script = `const e=require(${JSON.stringify(path.resolve(__dirname, '../src/utils/execution'))});
    e.queryTask=()=>{throw Error('cloud query forbidden')};
    require(${JSON.stringify(path.resolve(__dirname, '../src/commands/resume'))}).resume({cwd:process.argv[1],writeSummary:true,json:true});`;
  const cfg = path.join(f.cwd, '.oma/loop.json');
  write(cfg, { exp_id: f.id, round: 'r2' });
  const r = spawnSync(process.execPath, ['-e', script, f.cwd], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(JSON.parse(r.stdout).orphans[0].query.skipped, true);
});

test('layer declarations stay separate; missing scope/evidence and legacy results stay unknown', () => {
  const f = fixture();
  write(path.join(f.dir, 'checks.json'), { ready: true });
  write(path.join(f.dir, 'results.json'), { exp_id: f.id, gmTaskId: 'TASK_TEST', status: 'completed', assessment: {
    readiness: { status: 'passed', scope: 'synthetic software only', evidence: ['checks.json#/ready'] },
    training: { status: 'passed', scope: 'test', evidence: [] },
    behavior: { status: 'passed', evidence: ['checks.json'] },
    overall: { status: 'passed' },
    owner_acceptance: { status: 'passed', scope: 'missing review', evidence: ['missing-review.md'] },
  } });
  const r = cli(f, ['resume', '--write-summary', '--json']);
  assert.equal(r.current.assessment.readiness.status, 'passed');
  for (const layer of ['training', 'behavior', 'owner_acceptance', 'overall', 'deployment']) assert.equal(r.current.assessment[layer].status, 'unknown');
  const otherTask = JSON.parse(fs.readFileSync(path.join(f.dir, 'results.json'), 'utf8'));
  otherTask.gmTaskId = 'TASK_OTHER';
  write(path.join(f.dir, 'results.json'), otherTask);
  assert.equal(cli(f, ['resume', '--no-query', '--json']).current.assessment.readiness.status, 'unknown');
  write(path.join(f.dir, 'results.json'), { exp_id: 'exp-other', assessment: { readiness: { status: 'passed', scope: 'other', evidence: ['other.json'] } } });
  assert.equal(cli(f, ['resume', '--no-query', '--json']).current.assessment.readiness.status, 'unknown');
});

test('manual recovery and malformed managed blocks never overwrite summaries', () => {
  const f = fixture();
  const readme = fs.readFileSync(path.join(f.cwd, 'README.md'), 'utf8');
  const handoff = fs.readFileSync(path.join(f.cwd, '.oma/RESUME.md'), 'utf8');
  fs.writeFileSync(path.join(f.cwd, '.oma/loop.json'), '{broken');
  const r = cli(f, ['resume', '--write-summary', '--json'], 1);
  assert.equal(r.verdict, 'manual');
  assert.deepEqual(r.summaryFiles, []);
  assert.equal(fs.readFileSync(path.join(f.cwd, 'README.md'), 'utf8'), readme);
  assert.equal(fs.readFileSync(path.join(f.cwd, '.oma/RESUME.md'), 'utf8'), handoff);
  for (const invalid of ['<!-- OMA:CURRENT:START -->', '<!-- OMA:CURRENT:END --><!-- OMA:CURRENT:START -->', '<!-- OMA:CURRENT:START --><!-- OMA:CURRENT:START --><!-- OMA:CURRENT:END --><!-- OMA:CURRENT:END -->']) assert.throws(() => managedText(invalid, 'new\n'), /Malformed/);
  assert.equal(managedText('prefix<!-- OMA:CURRENT:START -->old<!-- OMA:CURRENT:END -->suffix', 'new\n'), 'prefix<!-- OMA:CURRENT:START -->\nnew\n<!-- OMA:CURRENT:END -->suffix');
  write(path.join(f.cwd, '.oma/loop.json'), { exp_id: f.id, pausedScopes: ['monitor'] });
  fs.writeFileSync(path.join(f.cwd, '.oma/RESUME.md'), '<!-- OMA:CURRENT:START -->broken');
  const failed = spawnSync(process.execPath, [entry, 'resume', '--write-summary', '--cwd', f.cwd], { encoding: 'utf8' });
  assert.equal(failed.status, 1);
  assert.equal(fs.readFileSync(path.join(f.cwd, 'README.md'), 'utf8'), readme); // both targets preflight before either write
});

test('source freshness and concurrent text updates preserve the newer evidence', () => {
  const f = fixture();
  const report = cli(f, ['resume', '--no-query', '--json']);
  const fingerprint = inputFingerprint(f.cwd);
  fs.appendFileSync(f.ledger, `20990101,exp-20990101-002,change,AI,yes,gate,待定,note\n`);
  assert.throws(() => writeSummaries(f.cwd, report, fingerprint), /Source facts changed/);
  const textFile = path.join(f.cwd, 'README.md');
  assert.throws(() => updateText(textFile, old => { fs.writeFileSync(textFile, 'newer user edit'); return old + 'stale writer'; }), /changed during update/);
  assert.equal(fs.readFileSync(textFile, 'utf8'), 'newer user edit');
  assert.equal(fs.existsSync(textFile + '.lock'), false);
});

test('multiple unresolved cards do not select the current task by directory order', () => {
  const f = fixture();
  write(path.join(f.cwd, '.oma/loop.json'), { exp_id: 'exp-old', round: 'r1' });
  for (const card of ['one', 'two']) {
    const ledger = path.join(f.cwd, '.oma/cards', card, `decision_log_${card}.csv`);
    fs.mkdirSync(path.dirname(ledger), { recursive: true });
    fs.writeFileSync(ledger, `date,exp_ref,change,source,adopted,prediction,outcome,note\n20990101,exp-${card},change,AI,yes,gate,待定,note\n`);
  }
  const before = fs.readFileSync(path.join(f.cwd, '.oma/loop.json'), 'utf8');
  const r = cli(f, ['resume', '--no-query', '--apply', '--write-summary', '--json'], 1);
  assert.equal(r.verdict, 'manual');
  assert.equal(fs.readFileSync(path.join(f.cwd, '.oma/loop.json'), 'utf8'), before);
  assert.deepEqual(r.summaryFiles, []);
});
