'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');
const { auditArtifacts } = require('../src/utils/artifacts');
const entry = path.resolve(__dirname, '../bin/oma.js');
const write = (p, v) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, typeof v === 'string' ? v : JSON.stringify(v)); };
function fixture(t) {
  const root = process.env.OMA_TEST_ROOT || os.tmpdir();
  fs.mkdirSync(root, { recursive: true });
  const cwd = fs.mkdtempSync(path.join(root, 'oma-artifacts-'));
  t.after(() => {
    assert.equal(path.dirname(cwd), path.resolve(root));
    fs.rmSync(cwd, { recursive: true, force: true });
  });
  const id = 'exp-20990101-001', dir = path.join(cwd, '.oma/experiments', id);
  const basis = 'Synthetic fixture: simulation-only file lifecycle tests';
  write(path.join(cwd, '.oma/requirements.md'), basis);
  write(path.join(dir, 'config.json'), { exp_id: id, gmTaskId: 'TASK_TEST', deployment: {
    target: 'simulation_only', scope: 'synthetic file tests', basis: { path: '.oma/requirements.md', sha256: crypto.createHash('sha256').update(basis).digest('hex') },
  } });
  write(path.join(cwd, '.oma/loop.json'), { exp_id: id });
  const results = { exp_id: id, gmTaskId: 'TASK_TEST', artifacts: [] };
  const save = () => write(path.join(dir, 'results.json'), results);
  save();
  return { cwd, id, dir, results, save };
}
const artifact = (p, extra = {}) => ({ path: p, role: 'raw', required: true, rebuild: null, dependencies: [], consumers: ['verdict evidence'], retention: 'retain with this round', ...extra });
function cli(f, args, input) {
  return spawnSync(process.execPath, [entry, ...args, '--cwd', f.cwd, '--no-color'], { encoding: 'utf8', input });
}

test('scoped audit is repeatable, read-only, and uses grouped manifests without per-file entries', t => {
  const f = fixture(t);
  write(path.join(f.dir, 'raw/run.csv'), 'synthetic data');
  write(path.join(f.dir, 'raw-manifest.json'), { files: ['raw/run.csv'] });
  write(path.join(f.dir, 'verdict.md'), 'Evidence: raw/run.csv');
  f.results.artifacts.push(artifact('raw', { manifest: 'raw-manifest.json' }));
  f.save();
  write(path.join(f.cwd, '.oma/experiments/other/unclassified.json'), '{}'); // do not audit all rounds
  const before = fs.readFileSync(path.join(f.dir, 'results.json'), 'utf8');
  const args = ['doctor', '--artifacts', '--exp-ref', f.id, '--json'];
  const r = cli(f, args);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.deepEqual(JSON.parse(r.stdout), { exp_id: f.id, status: 'passed', files: 5, indexed: 1, issues: [] });
  assert.equal(cli(f, args).stdout, r.stdout);
  assert.equal(fs.readFileSync(path.join(f.dir, 'results.json'), 'utf8'), before);
  assert.deepEqual(fs.readdirSync(f.dir).sort(), ['config.json', 'raw', 'raw-manifest.json', 'results.json', 'verdict.md']);
  if (process.platform === 'win32') {
    f.results.artifacts[0].path = 'RAW';
    f.results.artifacts[0].manifest = 'RAW-MANIFEST.JSON';
    f.save();
    assert.equal(auditArtifacts(f.cwd).status, 'passed');
  }
});

test('unclassified files, scratch even if indexed, and missing dependencies cannot pass', t => {
  const f = fixture(t);
  write(path.join(f.dir, 'work/request.json'), '{}');
  write(path.join(f.dir, 'extra.py'), '# once');
  write(path.join(f.dir, 'score.json'), '{}');
  f.results.artifacts.push(artifact('work/request.json', { role: 'cache' }), artifact('score.json', { role: 'derived', dependencies: ['missing.csv'] }));
  f.save();
  const r = cli(f, ['doctor', '--artifacts', '--json']);
  assert.equal(r.status, 1);
  const report = JSON.parse(r.stdout);
  assert.equal(report.status, 'needs_attention');
  assert.deepEqual(new Set(report.issues.map(i => i.kind)), new Set(['scratch', 'unclassified', 'dependency']));
  assert.equal(fs.existsSync(path.join(f.dir, 'work/request.json')), true); // no auto deletion
});

test('bad grouping, duplicate entries, missing required files and malformed indexes are reported', t => {
  const f = fixture(t);
  write(path.join(f.dir, 'raw/data.csv'), 'data');
  f.results.artifacts.push(artifact('.'), artifact('raw'), artifact('missing.pt'), artifact('config.json'), artifact('config.json'), { path: 'bad', role: 'other' });
  f.save();
  const report = auditArtifacts(f.cwd, f.id);
  assert.equal(report.status, 'needs_attention');
  for (const reason of ['whole experiment', 'manifest', 'Duplicate', 'Expected role']) assert.ok(report.issues.some(i => i.detail.includes(reason)), reason);
  assert.ok(report.issues.some(i => i.kind === 'missing' && i.path === 'missing.pt'));
  assert.ok(report.issues.some(i => i.kind === 'unclassified' && i.path === 'raw/data.csv'));
});

test('legacy, corrupt, wrong identity and absent selected rounds stay unknown', t => {
  const f = fixture(t);
  delete f.results.artifacts; f.save();
  assert.equal(auditArtifacts(f.cwd).status, 'unknown');
  f.results.artifacts = []; f.results.exp_id = 'other'; f.save();
  assert.equal(auditArtifacts(f.cwd).status, 'unknown');
  f.results.exp_id = f.id; f.results.gmTaskId = 'other'; f.save();
  assert.equal(auditArtifacts(f.cwd).status, 'unknown');
  write(path.join(f.dir, 'results.json'), '{broken');
  assert.equal(auditArtifacts(f.cwd).status, 'unknown');
  assert.equal(auditArtifacts(f.cwd, 'missing').status, 'unknown');
  assert.equal(auditArtifacts(f.cwd, '../other').status, 'unknown');
});

test('cross-round references are allowed; workspace escapes and junctions are not followed', t => {
  const f = fixture(t);
  write(path.join(f.cwd, '.oma/accepted/model.pt'), 'retained model');
  write(path.join(f.cwd, '.oma/accepted/source.json'), '{}');
  f.results.artifacts.push(artifact('.oma/accepted/model.pt', { dependencies: ['.oma/accepted/source.json#/config'] })); f.save();
  assert.equal(auditArtifacts(f.cwd).status, 'passed');
  f.results.artifacts.push(artifact('../../../../outside.pt')); f.save();
  assert.ok(auditArtifacts(f.cwd).issues.some(i => i.detail.includes('leaves workspace')));
  const target = path.join(f.cwd, 'do-not-follow');
  write(path.join(target, 'should-not-be-enumerated.json'), '{}');
  fs.symlinkSync(target, path.join(f.dir, 'linked'), process.platform === 'win32' ? 'junction' : 'dir');
  const report = auditArtifacts(f.cwd);
  assert.ok(report.issues.some(i => i.kind === 'link'));
  assert.ok(!report.issues.some(i => i.path.includes('should-not-be-enumerated')));
  f.results.artifacts.push(artifact('linked/should-not-be-enumerated.json')); f.save();
  assert.ok(auditArtifacts(f.cwd).issues.some(i => i.detail.includes('Link/junction')));
});

test('stdin registration including new ledger and backfill creates no payload files', t => {
  const f = fixture(t);
  const row = { date: '20990101', exp_ref: f.id, change: 'synthetic change', prediction: 'synthetic frozen gate', note: 'test' };
  const r = cli(f, ['decision', 'register', '--card', 'test', '--file', '-'], '\uFEFF' + JSON.stringify(row));
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const fill = cli(f, ['decision', 'backfill', '--card', 'test', '--exp-ref', f.id, '--outcome', '未达标', '--file', '-'], JSON.stringify({ note_append: 'synthetic evidence' }));
  assert.equal(fill.status, 0, fill.stdout + fill.stderr);
  assert.deepEqual(fs.readdirSync(f.dir).sort(), ['config.json', 'results.json']);
  const ledger = fs.readFileSync(path.join(f.cwd, '.oma/cards/test/decision_log_test.csv'), 'utf8');
  assert.match(ledger, /未达标/); assert.match(ledger, /synthetic evidence/);
});

test('bad or ambiguous stdin does not write a ledger; a rejected file input is preserved', t => {
  const f = fixture(t);
  for (const input of ['{bad', '[]', 'null', '']) {
    const r = cli(f, ['decision', 'register', '--card', 'bad', '--file', '-'], input);
    assert.equal(r.status, 1);
    assert.equal(fs.existsSync(path.join(f.cwd, '.oma/cards/bad')), false);
  }
  assert.equal(cli(f, ['decision', 'register', '--card', 'bad', '--file', '-', '--data', '{}'], '{}').status, 1);
  const request = path.join(f.dir, 'work/row.json'); write(request, { date: '20990101', exp_ref: f.id });
  assert.equal(cli(f, ['decision', 'register', '--card', 'test', '--file', request]).status, 1);
  assert.equal(fs.existsSync(request), true);
});
