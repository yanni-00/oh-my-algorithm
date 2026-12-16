'use strict';

const path = require('path');
const fs   = require('fs');

// Root of the OMA state directory (.oma/) relative to cwd
function omaDir(cwd = process.cwd()) {
  return path.join(cwd, '.oma');
}

// Canonical .oma paths
const OMA = {
  dir:             (cwd) => omaDir(cwd),
  requirements:    (cwd) => path.join(omaDir(cwd), 'requirements.md'),
  designs:         (cwd) => path.join(omaDir(cwd), 'designs'),
  impl:            (cwd) => path.join(omaDir(cwd), 'impl'),
  implChecklist:   (cwd) => path.join(omaDir(cwd), 'impl', 'impl-checklist.md'),
  experiments:     (cwd) => path.join(omaDir(cwd), 'experiments'),
  leaderboard:     (cwd) => path.join(omaDir(cwd), 'leaderboard.json'),
  best:            (cwd) => path.join(omaDir(cwd), 'best.json'),
  trajectory:      (cwd) => path.join(omaDir(cwd), 'trajectory.jsonl'),
  memory:          (cwd) => path.join(omaDir(cwd), 'memory.md'),
};

// Package root (where templates live)
function pkgRoot() {
  return path.resolve(__dirname, '..', '..');
}

function templatePath(name) {
  return path.join(pkgRoot(), 'templates', name);
}

// Helpers
function exists(p) {
  return fs.existsSync(p);
}

function readJSON(p) {
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch {
    return null;
  }
}

function readLines(p) {
  if (!exists(p)) return [];
  return fs.readFileSync(p, 'utf8').split('\n').filter(Boolean);
}

function readText(p) {
  if (!exists(p)) return null;
  return fs.readFileSync(p, 'utf8');
}

// Resolve declared local references without following links/junctions. Only
// explicitly pinned code sources may opt into paths outside the instance.
function localPath(cwd, base, ref, externalSource = false) {
  cwd = path.resolve(cwd);
  if (typeof ref !== 'string' || !ref.trim()) throw Error('Empty file reference');
  const name = ref.split('#')[0].replace(/\\/g, '/');
  if (!name || (!externalSource && path.isAbsolute(name)) ||
      (/^[A-Za-z][A-Za-z0-9+.-]*:/.test(name) && !(externalSource && /^[A-Za-z]:\//.test(name)))) throw Error(`Local relative path required: ${ref}`);
  const file = path.resolve(name.startsWith('.oma/') ? cwd : base, name);
  const rel = path.relative(cwd, file);
  if (!externalSource && (path.isAbsolute(rel) || rel === '..' || rel.startsWith('..' + path.sep))) throw Error(`Path leaves workspace: ${ref}`);
  let item = externalSource ? path.parse(file).root : cwd;
  for (const part of ['', ...path.relative(item, file).split(path.sep).filter(Boolean)]) {
    if (part) item = path.join(item, part);
    try {
      if (fs.lstatSync(item).isSymbolicLink()) throw Error(`Link/junction requires manual review: ${ref}`);
    } catch (e) { if (e.code !== 'ENOENT') throw e; }
  }
  return file;
}

// Generate the next experiment ID: exp-YYYYMMDD-NNN
function nextExpId(cwd = process.cwd()) {
  const expDir = OMA.experiments(cwd);
  const today  = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  let seq      = 1;

  if (exists(expDir)) {
    const existing = fs.readdirSync(expDir)
      .filter((d) => d.startsWith(`exp-${today}-`))
      .map((d) => parseInt(d.split('-').pop(), 10))
      .filter((n) => !isNaN(n));
    if (existing.length) seq = Math.max(...existing) + 1;
  }

  return `exp-${today}-${String(seq).padStart(3, '0')}`;
}

module.exports = { OMA, pkgRoot, templatePath, exists, readJSON, readLines, readText, nextExpId, localPath };
