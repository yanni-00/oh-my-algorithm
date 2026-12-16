'use strict';

// One rendering path for setup and verification. The receipt lives in config;
// installed assets are compared with the running CLI, never with themselves.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { pkgRoot, localPath } = require('./paths');
const PLATFORMS = { codex: 'AGENTS.md', 'meta-agent': 'AGENT.md', cursor: 'AGENTS.md', 'claude-code': 'CLAUDE.md' };
const OVERLAY = /\n\n---\n\n<!-- OMA:USER-OVERLAY:BEGIN[^\n]*-->\n[\s\S]*?<!-- OMA:USER-OVERLAY:END -->\s*$/;
const hash = data => crypto.createHash('sha256').update(data).digest('hex');
const normalize = text => text.replace(/\r\n/g, '\n');
const skip = name => ['.DS_Store', 'Thumbs.db', '.gitkeep', '__pycache__'].includes(name) || name.endsWith('.pyc');

function filesUnder(dir) {
  const files = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (skip(e.name)) continue;
    if (e.isSymbolicLink()) throw Error('Package assets must not contain links');
    const p = path.join(dir, e.name);
    if (e.isDirectory()) files.push(...filesUnder(p)); else if (e.isFile()) files.push(p);
  }
  return files.sort();
}

function distribution(platform, root = pkgRoot()) {
  if (!PLATFORMS[platform]) throw Error('Unknown OMA platform');
  const assets = new Map();
  const guide = normalize(fs.readFileSync(path.join(root, 'AGENTS.md'), 'utf8'));
  const native = platform === 'cursor' || platform === 'claude-code';
  const skillDir = native ? `.${platform === 'cursor' ? 'cursor' : 'claude'}/skills` : '.oma/skills';
  const body = guide.replace(/\.oma\/skills\//g, skillDir + '/');
  assets.set(PLATFORMS[platform], platform === 'cursor' ? guide : body);
  if (platform === 'cursor') assets.set('.cursor/rules/oma-core.mdc', '---\ndescription: OMA workflow constitution\nalwaysApply: true\n---\n\n' + body);
  const metadata = JSON.parse(fs.readFileSync(path.join(root, 'configs/skill-meta.json'), 'utf8'));
  const meta = metadata.skills || metadata;
  for (const file of filesUnder(path.join(root, 'skills'))) {
    const rel = path.relative(path.join(root, 'skills'), file).split(path.sep).join('/');
    if (rel.startsWith('evaluate/')) continue;
    let text = normalize(fs.readFileSync(file, 'utf8'));
    const stage = rel.split('/')[0];
    if (native && rel.endsWith('/SKILL.md') && !/^---\s*\n/.test(text) && meta[stage]) {
      text = `---\nname: ${meta[stage].name}\ndescription: ${JSON.stringify(meta[stage].description)}\n---\n\n` + text;
    }
    assets.set(skillDir + '/' + rel, text);
  }
  for (const file of filesUnder(path.join(root, 'templates'))) {
    assets.set('.oma/templates/' + path.relative(path.join(root, 'templates'), file).split(path.sep).join('/'), fs.readFileSync(file));
  }
  // A version string alone does not detect uncommitted base changes.
  const source = ['AGENTS.md', 'package.json'];
  for (const dir of ['bin', 'src', 'skills', 'templates', 'configs', 'tools']) {
    source.push(...filesUnder(path.join(root, dir)).map(p => path.relative(root, p).split(path.sep).join('/')));
  }
  const digest = hash(JSON.stringify(source.sort().map(p => [p, hash(fs.readFileSync(path.join(root, p)))])));
  return { assets, identity: { platform, version: JSON.parse(fs.readFileSync(path.join(root, 'package.json'))).version, source_sha256: digest } };
}

function auditInstallation(cwd, { root = pkgRoot(), receipt = true, platform } = {}) {
  const report = { status: 'unknown', issues: [] };
  try {
    const file = localPath(cwd, cwd, '.oma/config.json');
    const config = JSON.parse(fs.readFileSync(file, 'utf8'));
    const saved = config.toolchain;
    platform = platform || saved?.platform;
    const expected = distribution(platform, root);
    report.identity = expected.identity;
    if (receipt && Object.entries(expected.identity).some(([k, v]) => saved?.[k] !== v)) report.issues.push('CLI/source identity differs from config.toolchain; run setup with this base');
    for (const [rel, value] of expected.assets) {
      const p = localPath(cwd, cwd, rel);
      if (!fs.existsSync(p)) { report.issues.push(`Missing installed asset: ${rel}`); continue; }
      const guide = Object.values(PLATFORMS).includes(rel) || rel === '.cursor/rules/oma-core.mdc';
      const actual = guide ? normalize(fs.readFileSync(p, 'utf8')).replace(OVERLAY, '').trimEnd() : fs.readFileSync(p);
      const wanted = guide ? String(value).trimEnd() : Buffer.from(value);
      if (hash(actual) !== hash(wanted)) report.issues.push(`Installed asset differs from running CLI: ${rel}`);
    }
    report.status = report.issues.length ? 'failed' : 'passed';
  } catch (e) { report.issues.push(e.message); }
  return report;
}

module.exports = { distribution, auditInstallation, PLATFORMS, OVERLAY };
