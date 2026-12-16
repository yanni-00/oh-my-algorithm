'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const { lessonStore } = require('../src/commands/experience');
const entry = path.resolve(__dirname, '../bin/oma.js');
const configured = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../configs/experience.json'), 'utf8')).lessons_dir;
const nativeValidator = path.join(configured, 'validate_lessons_index.py');
const write = (p, v) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, typeof v === 'string' ? v : JSON.stringify(v)); };
function lesson(title = 'Scoped training evidence', category = 'training_dynamics', confidence = 'directional_only') {
  return `---\ntitle: "${title}"\ncategory: ${category}\nconfidence: ${confidence}\naudit_date: 2026-11-03\ntags:\n  - observations\napplicable_robots:\n  - G1\napplicable_tasks:\n  - walking\nsource_experiments:\n  - synthetic/exp-001\n---\n# ${title}\n\n## 现象\nSynthetic test evidence only.\n## 原因\nScoped observation comparison.\n## 结论\nNot a real robotics claim.\n## 适用范围\nSynthetic fixture.\n`;
}
function nativeEntry(name, title = 'Existing training lesson') {
  return { file: `experience/lessons/training_dynamics/${name}.md`, title, category: 'training_dynamics', confidence: 'directional_only', audit_date: '2026-11-03', tags: ['observations'], applicable_robots: ['G1'], applicable_tasks: ['walking'], source_experiments: ['synthetic/exp-001'], summary: 'Scoped synthetic observation comparison' };
}
function fixture(t) {
  const root = path.resolve(process.env.OMA_TEST_ROOT || os.tmpdir()); fs.mkdirSync(root, { recursive: true });
  const temp = fs.mkdtempSync(path.join(root, 'oma-lessons-'));
  t.after(() => { assert.equal(path.dirname(temp), root); fs.rmSync(temp, { recursive: true, force: true }); });
  const cwd = path.join(temp, 'task'), lab = path.join(temp, 'shared_lab'), lessons = path.join(lab, 'experience/lessons'), index = path.join(lab, 'lessons_index.json');
  write(path.join(cwd, '.oma/config.json'), { experience: { lessons_dir: lessons }, untouched: 'owner config' });
  for (const category of ['reward_design', 'training_dynamics', 'sim_to_real']) fs.mkdirSync(path.join(lessons, category), { recursive: true });
  fs.copyFileSync(nativeValidator, path.join(lessons, 'validate_lessons_index.py'));
  write(path.join(lessons, 'LESSONS_LIFECYCLE.md'), 'Fixture uses the existing native lifecycle.');
  write(index, { meta: { entry_count: 1, last_audit: '2026-11-03', allowed_confidence: ['validated', 'directional_only'], keep: 'preserve metadata' }, entries: [nativeEntry('existing')] });
  write(path.join(lessons, 'training_dynamics/existing.md'), lesson('Existing training lesson'));
  const draft = path.join(cwd, 'new_training.md'); write(draft, lesson());
  const cli = (args, expected = 0) => {
    const r = spawnSync(process.execPath, [entry, 'xp', ...args, '--cwd', cwd, '--no-color'], { encoding: 'utf8', timeout: 30000 });
    assert.equal(r.status, expected, r.stdout + r.stderr); return r.stdout;
  };
  return { temp, cwd, lab, lessons, index, draft, cli, add: () => cli(['add', '--file', draft, '--description', 'Scoped synthetic conclusion']) };
}

test('shared native index/search/show use --cwd override, preserve files and never create a parallel index', t => {
  const f = fixture(t), before = fs.readFileSync(f.index, 'utf8');
  const rows = JSON.parse(f.cli(['index', '--format', 'json']));
  assert.equal(rows[0].id, 'training_dynamics/existing');
  assert.match(f.cli(['search', 'observations', '--stage', 'tune']), /Existing training lesson/);
  assert.match(f.cli(['show', rows[0].id]), /Synthetic test evidence only/);
  assert.deepEqual(JSON.parse(f.cli(['index', '--category', 'reward_design', '--format', 'json'])), []);
  assert.equal(fs.readFileSync(f.index, 'utf8'), before);
  assert.equal(fs.existsSync(path.join(f.lab, 'xp-index.json')), false);
  assert.equal(fs.existsSync(path.join(f.cwd, '.oma/experiences')), false);
});

test('file-first add uses native parser/validator, preserves source/metadata and rejects duplicates', t => {
  const f = fixture(t), draft = fs.readFileSync(f.draft, 'utf8');
  assert.match(f.add(), /Training lesson added/);
  const index = JSON.parse(fs.readFileSync(f.index, 'utf8'));
  assert.equal(index.meta.entry_count, 2); assert.equal(index.meta.keep, 'preserve metadata');
  assert.equal(index.entries[1].summary, 'Scoped synthetic conclusion');
  assert.equal(fs.readFileSync(path.join(f.lessons, 'training_dynamics/new_training.md'), 'utf8'), draft);
  assert.equal(fs.readFileSync(f.draft, 'utf8'), draft);
  assert.match(f.cli(['validate']), /validate_lessons_index: OK/);
  const before = fs.readFileSync(f.index, 'utf8');
  f.cli(['add', '--file', f.draft, '--description', 'same lesson'], 1);
  assert.equal(fs.readFileSync(f.index, 'utf8'), before);
  assert.ok(!fs.readdirSync(f.lab).some(n => n.endsWith('.lock') || n.endsWith('.candidate') || n.endsWith('.tmp')));
});

test('invalid native metadata or mechanism category never writes a lesson', t => {
  const f = fixture(t), before = fs.readFileSync(f.index, 'utf8');
  for (const body of [lesson('Bad', 'oma_mechanism'), lesson('Bad', 'training_dynamics', 'unverified'), lesson().replace('  - synthetic/exp-001', '')]) {
    write(f.draft, body); f.cli(['add', '--file', f.draft, '--description', 'test'], 1);
    assert.equal(fs.readFileSync(f.index, 'utf8'), before);
  }
  assert.equal(fs.existsSync(path.join(f.lessons, 'training_dynamics/new_training.md')), false);
  f.cli(['add', '--stage', 'tune'], 1); // no interactive hang or personal-format fallback
});

test('missing store, damaged index and explicit empty setting fail instead of creating another library', t => {
  const f = fixture(t);
  write(f.index, { meta: { entry_count: 0 }, entries: [nativeEntry('existing')] }); f.cli(['index'], 1);
  write(f.index, '{broken'); f.cli(['index'], 1); assert.equal(fs.readFileSync(f.index, 'utf8'), '{broken');
  write(path.join(f.cwd, '.oma/config.json'), { experience: { lessons_dir: '' } }); f.cli(['index'], 1);
  write(path.join(f.cwd, '.oma/config.json'), { experience: { lessons_dir: path.join(f.temp, 'missing/experience/lessons') } }); f.cli(['index'], 1);
  assert.equal(fs.existsSync(path.join(f.temp, 'missing')), false);
});

test('native validator rejection rolls back only the new unchanged body and retains the index/source', t => {
  const f = fixture(t), before = fs.readFileSync(f.index, 'utf8');
  fs.appendFileSync(path.join(f.lessons, 'validate_lessons_index.py'), '\n_fixture_main=main\ndef main():\n    if str(INDEX_PATH).endswith(".candidate"):\n        print("fixture candidate rejected")\n        return 1\n    return _fixture_main()\n');
  f.cli(['add', '--file', f.draft, '--description', 'test'], 1);
  assert.equal(fs.readFileSync(f.index, 'utf8'), before);
  assert.equal(fs.existsSync(path.join(f.lessons, 'training_dynamics/new_training.md')), false);
  assert.equal(fs.existsSync(f.draft), true);
  assert.ok(!fs.readdirSync(f.lab).some(n => /\.(lock|candidate|tmp)$/.test(n)));
});

test('team delete/tag are refused; reindex validates without destroying native summaries', t => {
  const f = fixture(t), before = fs.readFileSync(f.index, 'utf8'), body = fs.readFileSync(path.join(f.lessons, 'training_dynamics/existing.md'), 'utf8');
  f.cli(['delete', 'training_dynamics/existing'], 1); f.cli(['tag', 'training_dynamics/existing', 'new'], 1);
  assert.match(f.cli(['reindex']), /validate_lessons_index: OK/);
  assert.equal(fs.readFileSync(f.index, 'utf8'), before);
  assert.equal(fs.readFileSync(path.join(f.lessons, 'training_dynamics/existing.md'), 'utf8'), body);
});

test('index path escapes and linked category roots fail without following them', t => {
  const f = fixture(t), index = JSON.parse(fs.readFileSync(f.index, 'utf8'));
  index.entries[0].file = 'experience/lessons/training_dynamics/../../../outside.md'; write(f.index, index); f.cli(['show', 'outside'], 1);
  index.entries[0] = nativeEntry('existing'); write(f.index, index);
  const target = path.join(f.temp, 'other'); fs.mkdirSync(target);
  fs.symlinkSync(target, path.join(f.lessons, 'training_dynamics/linked'), process.platform === 'win32' ? 'junction' : 'dir');
  index.entries[0].file = 'experience/lessons/training_dynamics/linked/escape.md'; write(f.index, index); f.cli(['index'], 1);
});

test('package default selects the user-designated existing team store without modifying task config', t => {
  const f = fixture(t); write(path.join(f.cwd, '.oma/config.json'), { ownerSetting: 'preserve' });
  const before = fs.readFileSync(path.join(f.cwd, '.oma/config.json'), 'utf8');
  assert.equal(lessonStore(f.cwd).lessons, path.resolve(configured));
  assert.equal(fs.readFileSync(path.join(f.cwd, '.oma/config.json'), 'utf8'), before);
});
