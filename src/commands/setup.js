"use strict";

const fs = require('fs');
const path = require('path');
const { distribution, auditInstallation, PLATFORMS, OVERLAY } = require('../utils/installation');
const { updateObject } = require('../utils/execution');
const { localPath } = require('../utils/paths');
const { header, ok, warn, info } = require('../utils/print');

async function setup({ cwd = process.cwd(), force = false, platform = 'codex', overlay = null } = {}) {
  cwd = path.resolve(cwd);
  const { assets, identity } = distribution(platform);
  header('oma setup — shared distribution');
  for (const dir of ['.oma', '.oma/designs', '.oma/impl', '.oma/experiments', '.oma/paper']) {
    fs.mkdirSync(localPath(cwd, cwd, dir), { recursive: true });
  }
  // Runtime state and user requirements are never overwritten by an asset upgrade.
  const configPath = localPath(cwd, cwd, '.oma/config.json');
  if (!fs.existsSync(configPath)) fs.writeFileSync(configPath, JSON.stringify({
    schema_version: '1.0', created_at: new Date().toISOString(), project_name: path.basename(cwd),
    seeds_per_config: 3, metric_higher_is_better: true,
    gradmotion: { projectId: null, goodsId: null, imageId: null, imageVersion: null },
  }, null, 2) + '\n');
  for (const name of ['requirements.md', 'memory.md', 'knowledge.md']) {
    const dest = localPath(cwd, cwd, '.oma/' + name);
    if (!fs.existsSync(dest)) {
      fs.writeFileSync(dest, assets.get('.oma/templates/' + name));
    }
  }
  for (const [rel, content] of assets) {
    const dest = localPath(cwd, cwd, rel);
    if (fs.existsSync(dest) && !force) continue;
    let next = content;
    if (fs.existsSync(dest)) {
      const suffix = fs.readFileSync(dest, 'utf8').replace(/\r\n/g, '\n').match(OVERLAY);
      if (suffix) next = String(content).trimEnd() + suffix[0];
    }
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, next);
  }
  if (overlay) {
    const source = path.resolve(cwd, overlay);
    const rel = platform === 'cursor' ? '.cursor/rules/oma-core.mdc' : PLATFORMS[platform];
    const dest = localPath(cwd, cwd, rel);
    const body = fs.readFileSync(source, 'utf8').trimEnd();
    const guide = fs.readFileSync(dest, 'utf8').replace(/\r\n/g, '\n').replace(OVERLAY, '').trimEnd();
    fs.writeFileSync(dest, guide + '\n\n---\n\n<!-- OMA:USER-OVERLAY:BEGIN -->\n' + body + '\n<!-- OMA:USER-OVERLAY:END -->\n');
  }
  const ignore = localPath(cwd, cwd, '.gitignore');
  const previous = fs.existsSync(ignore) ? fs.readFileSync(ignore, 'utf8') : '';
  const needed = ['.oma/experiments/', '.oma/leaderboard.json', '.oma/best.json', '.oma/trajectory.jsonl', '.oma/templates/',
    platform === 'cursor' ? '.cursor/skills/' : platform === 'claude-code' ? '.claude/skills/' : '.oma/skills/'];
  if (platform === 'cursor') needed.push('.cursor/rules/oma-core.mdc');
  const missing = needed.filter(line => !previous.split(/\r?\n/).includes(line));
  if (missing.length) fs.writeFileSync(ignore, previous + '\n# oh-my-algorithm generated assets/state\n' + missing.join('\n') + '\n');
  const checked = auditInstallation(cwd, { receipt: false, platform });
  if (checked.status !== 'passed') {
    for (const issue of checked.issues) warn('installation', issue);
    warn('setup incomplete', 'Existing assets were preserved. Review local changes, then explicitly use setup --force to replace tooling only.');
    process.exitCode = 1;
    return checked;
  }
  updateObject(configPath, config => ({ ...config, toolchain: identity }));
  ok('installation', 'CLI, skills and templates match; identity recorded in .oma/config.json');
  info('Check installation', 'oma doctor --installation --json');
  return checked;
}

module.exports = { setup };
