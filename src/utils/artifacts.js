'use strict';

// Read-only, one-round inventory. results.artifacts is the only index.
// No deletion, manifest rewriting, content-based deduplication or cloud access.
const fs = require('fs');
const path = require('path');
const { readObject } = require('./execution');
const { localPath } = require('./paths');

const CORE = new Set(['config.json', 'results.json', 'verdict.md']);
const ROLES = new Set(['input', 'raw', 'derived', 'cache']);
const text = v => typeof v === 'string' && v.trim().length > 0;
const strings = v => Array.isArray(v) && v.every(text);
const key = file => process.platform === 'win32' ? file.toLowerCase() : file;
const within = (root, file) => {
  const rel = path.relative(root, file);
  return !path.isAbsolute(rel) && rel !== '..' && !rel.startsWith('..' + path.sep);
};

function auditArtifacts(cwd, expRef) {
  cwd = path.resolve(cwd);
  const report = { exp_id: expRef || null, status: 'unknown', files: 0, indexed: 0, issues: [] };
  const issue = (kind, file, detail) => report.issues.push({ kind, path: file, detail });
  try {
    if (!expRef) {
      const loop = localPath(cwd, cwd, '.oma/loop.json');
      expRef = readObject(loop).exp_id;
    }
    if (typeof expRef !== 'string' || !/^[A-Za-z0-9_-]+$/.test(expRef)) throw Error('Provide one experiment ID via --exp-ref or loop.exp_id');
    report.exp_id = expRef;
    const dir = localPath(cwd, cwd, `.oma/experiments/${expRef}`);
    const configFile = localPath(cwd, dir, 'config.json');
    const resultsFile = localPath(cwd, dir, 'results.json');
    const beforeConfig = fs.readFileSync(configFile, 'utf8');
    const beforeResults = fs.readFileSync(resultsFile, 'utf8');
    const config = readObject(configFile), results = readObject(resultsFile);
    if ((config.exp_id && config.exp_id !== expRef) || (config.expId && config.expId !== expRef) || results.exp_id !== expRef) throw Error('Experiment identity missing/mismatched in config/results');
    if (config.gmTaskId && config.gmTaskId !== results.gmTaskId) throw Error('Task identity missing/mismatched in results');
    if (!Array.isArray(results.artifacts)) throw Error('results.artifacts missing; legacy inventory is unknown, not clean');
    const entries = [], seen = new Set();
    for (const a of results.artifacts) {
      try {
        if (!a || !ROLES.has(a.role) || typeof a.required !== 'boolean' || !strings(a.dependencies) ||
            !strings(a.consumers) || !a.consumers.length || !text(a.retention) || !(a.rebuild === null || text(a.rebuild))) throw Error('Expected role, required, dependencies[], consumers[], retention and rebuild (text or null)');
        const file = localPath(cwd, dir, a.path);
        if (file === dir || within(file, dir)) throw Error('Cannot index the whole experiment or its ancestor');
        if (seen.has(key(file))) throw Error('Duplicate artifact path');
        seen.add(key(file));
        const stat = fs.existsSync(file) ? fs.lstatSync(file) : null;
        if (!stat && a.required) issue('missing', a.path, 'Required artifact missing');
        if (stat && !stat.isFile() && !stat.isDirectory()) throw Error('Unsupported artifact type');
        let manifest = null;
        if (stat?.isDirectory()) {
          if (!text(a.manifest)) throw Error('Directory groups require an existing manifest reference');
          manifest = localPath(cwd, dir, a.manifest);
          if (!fs.existsSync(manifest) || !fs.lstatSync(manifest).isFile()) throw Error('Directory manifest missing');
        }
        for (const ref of a.dependencies) {
          const dependency = localPath(cwd, dir, ref);
          if (!fs.existsSync(dependency)) issue('dependency', ref, `Missing dependency of ${a.path}`);
        }
        entries.push({ file, directory: !!stat?.isDirectory(), manifest });
      } catch (e) { issue('index', a?.path || '(entry)', e.message); }
    }
    report.indexed = entries.length;
    function walk(folder) {
      for (const name of fs.readdirSync(folder).sort()) {
        const file = path.join(folder, name);
        const rel = path.relative(dir, file).split(path.sep).join('/');
        const stat = fs.lstatSync(file);
        if (stat.isSymbolicLink()) { issue('link', rel, 'Link/junction not followed'); continue; }
        if (stat.isDirectory()) { walk(file); continue; }
        report.files++;
        if (rel.startsWith('work/')) { issue('scratch', rel, 'Resolve temporary input; preserve needed failure evidence outside work/ before closing'); continue; }
        if (!CORE.has(rel) && !entries.some(a => key(a.file) === key(file) || (a.manifest && key(a.manifest) === key(file)) || (a.directory && within(a.file, file)))) issue('unclassified', rel, 'Reuse, remove a confirmed temporary file, or explain its lasting use in results.artifacts');
      }
    }
    walk(dir);
    if (fs.readFileSync(configFile, 'utf8') !== beforeConfig || fs.readFileSync(resultsFile, 'utf8') !== beforeResults) throw Error('Config/results changed during audit; retry');
    report.status = report.issues.length ? 'needs_attention' : 'passed';
  } catch (e) { issue('unknown', report.exp_id || '(current)', e.message); }
  return report;
}

module.exports = { auditArtifacts };
