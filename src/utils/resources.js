'use strict';

// Offline admission over adapter-provided quotes and account observations.
// No account pool, credentials, global login, cloud call or reservation ledger.
const text = v => typeof v === 'string' && !!v.trim();
const need = (v, message) => { if (!v) throw Error(message); };
const amount = v => Number.isSafeInteger(v) && v >= 0;

function accountIdentity(a) {
  need(a && text(a.id) && /^[A-Za-z0-9_-]+$/.test(a.profile || '') &&
    /^[A-Z][A-Z0-9_]*$/.test(a.keyEnv || '') && a.keyEnv !== 'FLUX_API_KEY' &&
    /^https?:\/\/[^\s]+$/.test(a.baseUrl || ''), 'Account needs public id, profile, dedicated keyEnv and baseUrl; never store a key');
  need(Object.keys(a).every(k => ['id', 'profile', 'keyEnv', 'baseUrl'].includes(k)), 'Account binding stores public references only, not credentials');
  return { id: a.id, profile: a.profile, keyEnv: a.keyEnv, baseUrl: a.baseUrl };
}

function executionPlanDigest(config, digest) {
  const execution = { ...config.execution };
  for (const key of ['resource', 'account', 'terminal', 'delivery']) delete execution[key];
  const clean = { ...config, execution };
  for (const key of ['gmTaskId', 'started_at', 'startedAt', 'updated_at', 'updatedAt']) delete clean[key];
  return digest(clean);
}

function resourceAdmission(config, { pin, digest, now = Date.now() }) {
  const e = config.execution || {}, plan = e.plan, r = e.resource;
  need(plan && ['local', 'gradmotion'].includes(plan.provider), 'execution.plan.provider must identify the actual execution backend');
  need(!config.gmTaskId || plan.provider === 'gradmotion', 'A bound GM task cannot use a local-resource exemption');
  need(plan.provider === 'local' ? Array.isArray(plan.command) && plan.command.length && plan.command.every(text)
    : plan.request && typeof plan.request === 'object' && !Array.isArray(plan.request) && Object.keys(plan.request).length,
  'Execution plan needs the actual local command or platform request');
  const planSha256 = executionPlanDigest(config, digest);
  const result = { planSha256, selectedAccount: null, rejectedAccounts: [] };
  need(r && r.plan_sha256 === planSha256, `Resource quote missing/stale; bind execution.resource.plan_sha256=${planSha256}`);
  const evidence = refs => {
    need(Array.isArray(refs) && refs.length, 'Resource decision needs pinned actual evidence');
    refs.forEach(ref => pin(ref));
  };
  if (plan.provider === 'local') {
    need(r.mode === 'local' && text(r.scope), 'Local execution needs explicit resource scope, not a cloud-quota exemption');
    evidence(r.evidence);
    return result;
  }
  need(r.mode === 'metered' && r.required && amount(r.required.amount) && text(r.required.unit), 'Metered execution needs an actual full-run requirement in integer billing units');
  evidence(r.required.evidence);
  need(Array.isArray(r.candidates) && r.candidates.length, 'No observed account candidates; adequacy is unknown');
  const seen = new Set();
  for (const c of r.candidates) {
    try {
      const a = accountIdentity(c.account), key = JSON.stringify(a);
      need(!seen.has(a.id), 'Duplicate account candidate'); seen.add(a.id);
      need(c.plan_sha256 === planSha256 && c.request_check === 'passed', 'Candidate account has not verified access to this exact request/project/resources');
      const observed = Date.parse(c.observed_at), expiry = Date.parse(c.valid_until);
      need(Number.isFinite(observed) && Number.isFinite(expiry) && observed <= now && now < expiry, 'Account observation expired or has an invalid time window');
      need(c.unit === r.required.unit && amount(c.balance) && amount(c.reserved), 'Unknown balance/reservations or mismatched billing units');
      evidence(c.evidence);
      need(c.balance - c.reserved >= r.required.amount, 'Available balance after reservations is insufficient');
      // A task already created belongs to its bound account for its whole life.
      if (config.gmTaskId) need(e.account && JSON.stringify(accountIdentity(e.account)) === key, 'Existing task belongs to another or unknown account');
      if (!result.selectedAccount || (e.account && JSON.stringify(accountIdentity(e.account)) === key)) result.selectedAccount = a;
    } catch (error) { result.rejectedAccounts.push({ id: c.account?.id || 'unknown', reason: error.message }); }
  }
  need(result.selectedAccount, 'No verified account can cover this run; refresh observations or choose a funded authorized account');
  result.bindingRequired = !e.account || JSON.stringify(accountIdentity(e.account)) !== JSON.stringify(result.selectedAccount);
  return result;
}

function platformEnvironment(account, env = process.env) {
  const a = accountIdentity(account);
  need(text(env[a.keyEnv]), 'Bound account credential environment variable is unavailable; no global fallback');
  const child = { ...env };
  child.FLUX_API_KEY = env[a.keyEnv];
  child.FLUX_PROFILE = a.profile;
  child.FLUX_BASE_URL = a.baseUrl;
  return child;
}

module.exports = { resourceAdmission, executionPlanDigest, accountIdentity, platformEnvironment };
