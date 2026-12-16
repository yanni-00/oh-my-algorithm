'use strict';

// Training admission is derived from existing config/results, never persisted
// as another ready flag. The task adapter remains responsible for real tests.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { localPath } = require('./paths');
const { controlState } = require('./execution');
const { auditInstallation } = require('./installation');
const { resourceAdmission, executionPlanDigest } = require('./resources');
const CHECKS = ['observations', 'preprocessing', 'timing', 'action', 'guards', 'entry'];
const RUNTIME_CHECKS = ['environment', 'assets', 'training', 'normalization', 'delivery', 'load', 'rollout'];
const text = v => typeof v === 'string' && !!v.trim();
const requireThat = (condition, message) => { if (!condition) throw Error(message); };
function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(k => [k, canonical(value[k])]));
  return value;
}
const contractDigest = contract => crypto.createHash('sha256').update(JSON.stringify(canonical(contract))).digest('hex');

function fileHash(file) {
  const fd = fs.openSync(file, 'r'), hash = crypto.createHash('sha256'), buffer = Buffer.alloc(64 * 1024);
  try {
    requireThat(fs.fstatSync(fd).isFile(), `Expected file: ${file}`);
    let n;
    while ((n = fs.readSync(fd, buffer, 0, buffer.length, null))) hash.update(buffer.subarray(0, n));
    return hash.digest('hex');
  } finally { fs.closeSync(fd); }
}

function pointer(value, ref) {
  requireThat(typeof ref === 'string' && ref.startsWith('/'), 'Expected JSON pointer');
  for (const name of ref.slice(1).split('/').map(s => s.replace(/~1/g, '/').replace(/~0/g, '~'))) {
    requireThat(value && Object.hasOwn(value, name), `Missing pointer: ${ref}`);
    value = value[name];
  }
  return value;
}

function trainingAdmission(cwd, expRef, { phase = 'launch', now = Date.now(), allowUnbound = false } = {}) {
  cwd = path.resolve(cwd);
  const report = { exp_id: expRef || null, phase, canTrain: false, stage: 'unknown', contractSha256: null, reasons: [] };
  const snapshots = new Map();
  const capture = file => {
    const hash = fileHash(file);
    requireThat(!snapshots.has(file) || snapshots.get(file) === hash, 'Source changed during preflight');
    snapshots.set(file, hash);
    return hash;
  };
  const read = file => { capture(file); return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')); };
  const pin = (ref, base, external = false) => {
    requireThat(ref && text(ref.path) && /^[a-f0-9]{64}$/i.test(ref.sha256 || ''), 'Expected pinned path / SHA256');
    const file = localPath(cwd, base, ref.path, external);
    requireThat(capture(file) === ref.sha256.toLowerCase(), `Stale source/evidence: ${ref.path}`);
    return file;
  };
  const jsonRef = (ref, base) => {
    requireThat(text(ref) && ref.includes('#/'), 'Expected local JSON file#/pointer reference');
    const file = localPath(cwd, base, ref);
    const whole = read(file);
    return { file, whole, value: pointer(whole, ref.slice(ref.indexOf('#') + 1)) };
  };
  const resolveContract = (value, base) => {
    if (value?.ref) value = jsonRef(value.ref, base).value;
    requireThat(value && !value.ref && Array.isArray(value.sources) && Array.isArray(value.observations), 'Missing contract inventory; reference the original definition, not a chain');
    return value;
  };
  const runtimePipeline = (value, base) => {
    if (value?.ref) value = jsonRef(value.ref, base).value;
    requireThat(value && !value.ref && Array.isArray(value.sources) && value.sources.length, 'Define execution.pipeline with pinned runtime/environment/asset sources; no reference chains');
    for (const name of ['environment', 'assets', 'entry', 'normalization', 'delivery', 'rollout']) requireThat(text(value[name]), `Describe actual runtime pipeline: ${name}`);
    for (const source of value.sources) pin(source, cwd, true);
    return value;
  };
  const runtimeDigest = (config, base, deployment) => {
    const pipeline = runtimePipeline(config.execution?.pipeline, base);
    // Bind the proof to effective request/config fields rather than merely
    // trusting an unchanged environment description alongside a new request.
    const bindings = {};
    for (const name of ['environment', 'assets', 'entry', 'normalization', 'delivery', 'rollout']) {
      const refs = pipeline.bindings?.[name];
      requireThat(Array.isArray(refs) && refs.length, `Bind actual execution fields: pipeline.bindings.${name}`);
      bindings[name] = refs.map(ref => {
        requireThat(typeof ref === 'string' && !/^\/execution\/(pipeline|resource|account|terminal|delivery)(\/|$)/.test(ref), 'Runtime bindings must address consumed execution fields, not reports or declarations');
        const value = pointer(config, ref);
        requireThat(value != null, `Unresolved runtime binding: ${ref}`);
        return value;
      });
    }
    return contractDigest({ pipeline, bindings, deployment });
  };
  const proofSource = (ref, base) => {
    const proof = jsonRef(ref, base), r = proof.whole, dir = path.dirname(proof.file);
    requireThat(path.basename(proof.file) === 'results.json' && typeof r.exp_id === 'string' && /^[A-Za-z0-9_-]+$/.test(r.exp_id) &&
      dir === localPath(cwd, cwd, `.oma/experiments/${r.exp_id}`), 'Readiness proof must belong to its source experiment/results.json');
    const config = read(localPath(cwd, dir, 'config.json'));
    requireThat(config.exp_id === r.exp_id && text(r.gmTaskId) && config.gmTaskId === r.gmTaskId, 'Proof source task/config mismatch');
    const c = r.checkpointInspection || config.execution?.delivery;
    requireThat(c && c.taskId === r.gmTaskId && c.loaded === true && c.finite === true && Number.isSafeInteger(c.iteration) && c.iteration >= 0, 'Proof needs a real loaded/finite checkpoint bound to the source task');
    const checkpoint = pin(c, dir), rel = path.relative(dir, checkpoint);
    requireThat(rel && !rel.startsWith('..') && !path.isAbsolute(rel) && fs.statSync(checkpoint).size > 0, 'Proof checkpoint must reside in its source experiment');
    if (config.checkpoint?.parent?.sha256) requireThat(c.sha256.toLowerCase() !== config.checkpoint.parent.sha256.toLowerCase(), 'An unchanged parent cannot prove a new trained pipeline');
    return { r, config, dir, value: proof.value };
  };
  try {
    requireThat(['register', 'launch'].includes(phase), 'Unknown admission phase');
    const loopFile = localPath(cwd, cwd, '.oma/loop.json');
    const loop = fs.existsSync(loopFile) ? read(loopFile) : {};
    requireThat(controlState(loop).loop, 'Loop paused; training admission held');
    expRef = expRef || loop.exp_id;
    requireThat(typeof expRef === 'string' && /^[A-Za-z0-9_-]+$/.test(expRef), 'Provide a single experiment ID');
    report.exp_id = expRef;
    const dir = localPath(cwd, cwd, `.oma/experiments/${expRef}`);
    const config = read(localPath(cwd, dir, 'config.json'));
    requireThat(config.exp_id === expRef, 'Config/experiment identity missing or mismatched');
    report.resourcePlanSha256 = executionPlanDigest(config, contractDigest);
    const d = config.deployment;
    requireThat(d && ['deployment', 'simulation_only'].includes(d.target), 'Declare deployment.target; missing legacy scope is unknown, not an exemption');
    pin(d.basis, dir); // User requirement/scope provenance, not a boolean waiver.
    if (d.target === 'simulation_only') {
      requireThat(text(d.scope), 'simulation_only requires an explicit non-deployment scope');
      report.stage = 'simulation_only';
    } else {
      requireThat(['probe', 'formal'].includes(d.stage), 'Deployment stage must be probe or formal');
      const contract = resolveContract(d.contract, dir);
      report.contractSha256 = contractDigest(contract);
      const roles = new Set();
      for (const source of contract.sources) { pin(source, cwd, true); roles.add(source.role); }
      requireThat(roles.has('training') && roles.has('deployment'), 'Pin both actual training and deployment sources');
      const names = new Set();
      requireThat(contract.observations.some(o => o?.audience === 'actor'), 'Actor inventory is empty');
      for (const o of contract.observations) {
        requireThat(o && text(o.name) && !names.has(o.name) && ['actor', 'privileged'].includes(o.audience) &&
          ['sensor', 'estimator', 'reference', 'simulation'].includes(o.source) && text(o.semantics) && text(o.conditions), 'Incomplete/duplicate observation provenance, semantics or validity conditions');
        names.add(o.name);
        requireThat(o.audience !== 'actor' || o.source !== 'simulation', `Actor ${o.name} depends on simulation truth; redesign or declare simulation-only research`);
      }
      for (const name of CHECKS.filter(n => n !== 'observations')) requireThat(text(contract.pipeline?.[name]), `Describe deployment pipeline: ${name}`);
      if (d.stage === 'probe') {
        requireThat(d.probe && ['scope', 'success_criteria', 'failure_action'].every(k => text(d.probe[k])), 'A probe needs scope, success criteria and a failure branch');
        const limit = pointer(config, d.probe.limit_ref);
        requireThat(Number.isFinite(limit) && limit > 0, 'Probe limit_ref must identify a positive execution limit in this config');
        report.probeLimit = { ref: d.probe.limit_ref, value: limit };
        report.stage = 'probe';
      } else {
        requireThat(text(d.proof_ref) && d.proof_ref.endsWith('#/assessment/readiness/deployment'), 'Use the existing results.assessment.readiness.deployment proof');
        const { r, config: sourceConfig, dir: proofDir, value: p } = proofSource(d.proof_ref, dir);
        requireThat(sourceConfig.deployment?.target === 'deployment' && contractDigest(resolveContract(sourceConfig.deployment.contract, proofDir)) === report.contractSha256, 'Proof model was trained under a different deployment contract');
        requireThat(r.assessment?.readiness?.status === 'passed' && p?.mode === 'deployment_closed_loop' && text(p.scope) && p.contract_sha256 === report.contractSha256, 'Need a same-contract deployment closed-loop proof, not static/parity-only checks');
        for (const name of CHECKS) requireThat(p.checks?.[name] === 'passed', `Closed-loop check unresolved: ${name}`);
        requireThat(Array.isArray(p.evidence) && p.evidence.length, 'Closed-loop proof needs pinned actual evidence');
        for (const ref of p.evidence) pin(ref, proofDir);
        report.stage = 'formal';
      }
    }
    if (phase === 'launch') {
      capture(localPath(cwd, cwd, '.oma/config.json'));
      const installed = auditInstallation(cwd);
      requireThat(installed.status === 'passed', 'Installation is unknown/mixed: ' + installed.issues.join('; '));
      report.toolchain = installed.identity;
      const e = config.execution || {};
      report.pipelineSha256 = runtimeDigest(config, dir, report.contractSha256);
      const stage = d.target === 'deployment' ? d.stage : e.stage;
      if (stage === 'probe') {
        const probe = d.target === 'deployment' ? d.probe : e.probe;
        requireThat(probe && ['scope', 'success_criteria', 'failure_action'].every(k => text(probe[k])) && Number.isFinite(pointer(config, probe.limit_ref)) && pointer(config, probe.limit_ref) > 0, 'Bootstrap needs a bounded probe and failure branch');
        report.runtime = 'bounded_probe';
      } else {
        requireThat(stage === 'formal', 'Declare execution.stage for simulation-only execution');
        const ref = e.readiness_ref || (d.proof_ref && d.proof_ref.replace(/\/deployment$/, ''));
        requireThat(text(ref) && ref.endsWith('#/assessment/readiness'), 'Formal execution needs results.assessment.readiness from an actual minimal run');
        const { r, config: source, dir: proofDir, value: readiness } = proofSource(ref, dir);
        const runtime = readiness?.runtime;
        requireThat(readiness?.status === 'passed' && r.assessment?.training?.status === 'passed' && runtime?.mode === 'end_to_end' && text(runtime.scope), 'Need completed minimal training, new-weight delivery/load and real feedback rollout, not static checks');
        requireThat(source.execution?.terminal?.taskId === r.gmTaskId && String(source.execution.terminal.status) === '5', 'Minimal-run training must have a bound finished observation, not just a result claim');
        const prior = runtimeDigest(source, proofDir, source.deployment?.target === 'deployment' ? contractDigest(resolveContract(source.deployment.contract, proofDir)) : null);
        requireThat(prior === report.pipelineSha256 && runtime.pipeline_sha256 === report.pipelineSha256, 'Runtime environment/assets/control changed; redo the minimal closure');
        for (const check of RUNTIME_CHECKS) requireThat(runtime.checks?.[check] === 'passed', `Runtime closure unresolved: ${check}`);
        requireThat(Array.isArray(runtime.evidence) && runtime.evidence.length, 'Runtime closure needs pinned actual execution evidence');
        runtime.evidence.forEach(ref => pin(ref, proofDir));
        report.runtime = 'verified_minimal_closure';
      }
      report.resource = resourceAdmission(config, { pin: ref => pin(ref, dir), digest: contractDigest, now });
      requireThat(allowUnbound || !report.resource.bindingRequired, 'Selected funded account must be bound before create/run: oma run bind-account --exp-ref ' + expRef);
      requireThat(auditInstallation(cwd).status === 'passed', 'Installation changed during preflight');
    }
    // Detect source/config/evidence writes while the report was being derived.
    for (const [file, hash] of snapshots) requireThat(fileHash(file) === hash, 'Source changed during preflight; retry');
    report.inputFingerprint = contractDigest([...snapshots]);
    report.canTrain = true;
  } catch (e) { report.stage = 'blocked'; report.reasons.push(e.message); }
  return report;
}

module.exports = { trainingAdmission, contractDigest, CHECKS, RUNTIME_CHECKS };
