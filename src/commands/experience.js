'use strict';

// Native team training lessons; no personal store, parallel index or Git writes.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
const { OMA, pkgRoot, localPath } = require('../utils/paths');
const { readObject, updateText } = require('../utils/execution');
const CATEGORIES = ['reward_design', 'training_dynamics', 'sim_to_real'];
const STAGES = { design: 'reward_design', tune: 'training_dynamics', deploy: 'sim_to_real' };
const KEYS = ['title', 'category', 'confidence', 'audit_date', 'tags', 'applicable_robots', 'applicable_tasks', 'source_experiments'];
const OPTIONAL = ['era', 'caveat', 'superseded_by'];
const text = v => typeof v === 'string' && !!v.trim();
const requireThat = (condition, reason) => { if (!condition) throw Error(reason); };

function lessonStore(cwd) {
  cwd = path.resolve(cwd);
  const config = readObject(path.join(OMA.dir(cwd), 'config.json'), true);
  const defaults = readObject(path.join(pkgRoot(), 'configs/experience.json'));
  const configured = Object.hasOwn(config, 'experience') ? config.experience?.lessons_dir : defaults.lessons_dir;
  requireThat(text(configured), 'Configure experience.lessons_dir; no personal-store fallback');
  const lessons = path.resolve(cwd, configured), root = path.resolve(lessons, '../..');
  requireThat(path.relative(path.join(root, 'experience/lessons'), lessons) === '', 'Use the native lab experience/lessons layout');
  localPath(root, root, 'experience/lessons');
  requireThat(fs.existsSync(lessons) && fs.statSync(lessons).isDirectory(), `Shared lessons directory missing: ${lessons}`);
  return { root, lessons, index: localPath(root, root, 'lessons_index.json'), validator: localPath(root, root, 'experience/lessons/validate_lessons_index.py') };
}

function entryPath(store, entry) {
  requireThat(CATEGORIES.includes(entry.category) && text(entry.file) && entry.file.startsWith(`experience/lessons/${entry.category}/`) && entry.file.endsWith('.md'), 'Invalid native lesson path/category');
  const file = localPath(store.root, store.root, entry.file);
  requireThat(!path.relative(path.join(store.lessons, entry.category), file).split(path.sep).includes('..'), 'Lesson leaves its category');
  return file;
}

function loadIndex(store) {
  const data = readObject(store.index);
  requireThat(data.meta && Array.isArray(data.entries) && data.meta.entry_count === data.entries.length, 'Shared lessons index malformed/count mismatched; never replace it with an empty XP index');
  const seen = new Set();
  for (const e of data.entries) {
    entryPath(store, e);
    requireThat(text(e.title) && text(e.summary) && ['validated', 'directional_only'].includes(e.confidence) && !seen.has(e.file), 'Invalid/duplicate active lesson entry');
    seen.add(e.file);
  }
  return data;
}

function python(store, code, args = []) {
  requireThat(fs.existsSync(store.validator), `Native lesson validator missing: ${store.validator}`);
  for (const command of ['python', 'python3']) {
    try { return execFileSync(command, ['-c', code, store.validator, ...args], { encoding: 'utf8', timeout: 30000, env: { ...process.env, PYTHONUTF8: '1' } }).trim(); }
    catch (e) {
      if (e.code === 'ENOENT') continue;
      throw Error(`Native lesson validation failed: ${(e.stdout || '') + (e.stderr || e.message)}`);
    }
  }
  throw Error('Python unavailable; refuse unvalidated team lesson writes');
}

function validate(store, candidate) {
  return python(store, 'import runpy,sys; from pathlib import Path; m=runpy.run_path(sys.argv[1]); m["main"].__globals__["INDEX_PATH"]=Path(sys.argv[2]); sys.exit(m["main"]())', [candidate || store.index]);
}

function lessonId(e) { return e.file.replace(/^experience\/lessons\//, '').replace(/\.md$/, ''); }
function selectEntry(entries, id) {
  requireThat(text(id), 'Provide a lesson ID from oma xp index');
  const hits = entries.filter(e => lessonId(e) === id || e.file === id || path.basename(e.file, '.md') === id);
  requireThat(hits.length === 1, 'Lesson missing or ambiguous; use category/name from the index');
  return hits[0];
}

function add(store, flags, cwd) {
  requireThat(text(flags['--file']) && text(flags['--description'] || flags['--desc']), 'Use xp add --file <native-frontmatter.md> --description <summary>; no interactive personal-XP format');
  const source = path.resolve(cwd, flags['--file']), content = fs.readFileSync(source, 'utf8').replace(/^\uFEFF/, '');
  const fm = JSON.parse(python(store, 'import runpy,sys,json; from pathlib import Path; m=runpy.run_path(sys.argv[1]); print(json.dumps(m["parse_frontmatter"](Path(sys.argv[2]).read_text(encoding="utf-8")),ensure_ascii=False))', [source]));
  requireThat(fm && KEYS.every(k => Object.hasOwn(fm, k)) && CATEGORIES.includes(fm.category) && ['validated', 'directional_only'].includes(fm.confidence) && text(fm.title) && /^\d{4}-\d{2}-\d{2}$/.test(fm.audit_date), 'Missing native lesson metadata or unsupported confidence/category');
  for (const key of ['tags', 'applicable_robots', 'applicable_tasks', 'source_experiments']) requireThat(Array.isArray(fm[key]) && fm[key].every(text) && (key === 'tags' || fm[key].length), `Need sourced lesson metadata: ${key}`);
  const category = flags['--category'] || (flags['--stage'] && STAGES[flags['--stage']]);
  requireThat(!category || category === fm.category, 'CLI category/stage disagrees with frontmatter');
  requireThat(!flags['--tag'], 'Put lesson tags in native frontmatter; --tag is a read filter');
  const name = flags['--name'] || path.basename(source, '.md');
  requireThat(/^[a-z][a-z0-9_]*$/.test(name), 'New lesson filename must be snake_case');
  const entry = { file: `experience/lessons/${fm.category}/${name}.md`, ...Object.fromEntries(KEYS.map(k => [k, fm[k]])), summary: flags['--description'] || flags['--desc'] };
  for (const key of OPTIONAL) if (Object.hasOwn(fm, key)) entry[key] = fm[key];
  const dest = entryPath(store, entry);
  validate(store);
  let created = false;
  try {
    updateText(store.index, before => {
      const index = JSON.parse(before);
      requireThat(!index.entries.some(e => e.file === entry.file || e.title === entry.title), 'Lesson exists; revise it through LESSONS_LIFECYCLE.md instead of duplicating');
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, content, { flag: 'wx' }); created = true;
      const next = { ...index, meta: { ...index.meta, entry_count: index.entries.length + 1, last_audit: new Date().toISOString().slice(0, 10) }, entries: [...index.entries, entry] };
      const candidate = `${store.index}.${crypto.randomUUID()}.candidate`;
      try {
        fs.writeFileSync(candidate, JSON.stringify(next, null, 2) + '\n', { flag: 'wx' });
        validate(store, candidate);
      } finally { if (fs.existsSync(candidate)) fs.unlinkSync(candidate); }
      return JSON.stringify(next, null, 2) + '\n';
    });
  } catch (e) {
    if (created && fs.existsSync(dest)) {
      if (fs.readFileSync(dest, 'utf8') === content) fs.unlinkSync(dest);
      else throw Error(`${e.message}; new file changed concurrently, left for review: ${dest}`);
    }
    throw e;
  }
  console.log(`Training lesson added: ${dest}\nIndex: ${store.index}\nNo Git commit/push performed.`);
}

const cell = v => String(v ?? '').replace(/[|\r\n]/g, ' ');
function printEntries(entries, format = 'md') {
  const rows = entries.map(e => ({ id: lessonId(e), ...e }));
  if (format === 'json') { console.log(JSON.stringify(rows, null, 2)); return; }
  console.log('| ID | 类别 | 标题 | 范围 / 置信度 | 摘要 |');
  console.log('|---|---|---|---|---|');
  for (const e of rows) console.log(`| ${cell(e.id)} | ${cell(e.category)} | ${cell(e.title)} | ${cell([...(e.applicable_robots || []), e.confidence].join(', '))} | ${cell(e.summary)} |`);
}

async function xp(args = [], flags = {}, { cwd = process.cwd() } = {}) {
  const sub = args[0];
  if (!sub || sub === 'help') {
    console.log('oma xp — 团队公共训练经验\nindex/list/search/show: read native lessons_index.json\nadd --file <native-frontmatter.md> --description <summary>: add and validate a training lesson\nvalidate/reindex: validate the native index, without rebuilding\n--category reward_design|training_dynamics|sim_to_real; --stage design|tune|deploy are aliases\nStorage: configs/experience.json; optional .oma/config.json experience.lessons_dir override\nExisting revisions/invalidation: team LESSONS_LIFECYCLE.md. No OMA mechanism lessons or home fallback.');
    return;
  }
  const store = lessonStore(cwd), index = loadIndex(store);
  requireThat(!flags['--stage'] || STAGES[flags['--stage']], 'Unsupported stage');
  requireThat(!flags['--category'] || CATEGORIES.includes(flags['--category']), 'Unsupported category');
  requireThat(!flags['--stage'] || !flags['--category'] || STAGES[flags['--stage']] === flags['--category'], 'Conflicting stage/category');
  if (sub === 'add') { add(store, flags, cwd); return; }
  if (sub === 'validate' || sub === 'reindex') { console.log(validate(store)); return; }
  if (['tag', 'delete', 'del'].includes(sub)) throw Error(`Shared lesson revisions/invalidation must follow ${path.join(store.lessons, 'LESSONS_LIFECYCLE.md')}; no personal-XP delete/tag rewrite`);
  if (sub === 'show') { console.log(fs.readFileSync(entryPath(store, selectEntry(index.entries, args[1])), 'utf8')); return; }
  requireThat(['index', 'list', 'search'].includes(sub), 'Unknown xp command; use oma help xp');
  const category = flags['--category'] || STAGES[flags['--stage']];
  let entries = index.entries.filter(e => (!category || e.category === category) && (!flags['--tag'] || e.tags?.includes(flags['--tag'])));
  if (sub === 'search') {
    const query = args.slice(1).join(' ') || flags['--query']; requireThat(text(query), 'Provide search terms');
    const terms = query.toLowerCase().split(/\s+/);
    entries = entries.filter(e => {
      const metadata = [lessonId(e), e.title, e.summary, ...(e.tags || []), ...(e.applicable_robots || []), ...(e.applicable_tasks || [])].join(' ').toLowerCase();
      return terms.some(term => metadata.includes(term));
    });
  }
  printEntries(entries, flags['--format']);
}

module.exports = { xp, lessonStore, loadIndex, CATEGORIES };
