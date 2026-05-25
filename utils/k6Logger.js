// In-memory collection of log entries across the script
const __entries = [];

// Keys that should be redacted anywhere they appear (case-insensitive)
const SENSITIVE_KEYS = [
  'authorization',
  'x-auth',
  'access_token',
  'id_token',
  'refresh_token',
  'api-key',
  'api_key',
  'apikey',
  'cookie',
  'set-cookie'
];

function isPlainObject(value) {
  return Object.prototype.toString.call(value) === '[object Object]';
}

function redactBearer(val) {
  if (typeof val === 'string') {
    // Obfuscate long bearer strings while keeping the scheme visible
    if (val.toLowerCase().startsWith('bearer ')) {
      return 'Bearer ***';
    }
  }
  return '***';
}

function redactStringByKey(key, val) {
  const lower = String(key).toLowerCase();
  if (SENSITIVE_KEYS.includes(lower)) {
    return redactBearer(val);
  }
  return val;
}

function redactUrl(u) {
  if (typeof u !== 'string') return u;
  try {
    // Mask common sensitive query params without fully parsing URL (k6 compatibility)
    const patterns = [
      'access_token', 'id_token', 'refresh_token', 'token', 'api_key', 'apikey', 'api-key', 'auth'
    ];
    let redacted = u;
    for (const p of patterns) {
      const re = new RegExp(`([?&]${p}=)([^&#]*)`, 'ig');
      redacted = redacted.replace(re, `$1***`);
    }
    return redacted;
  } catch (_) {
    return u;
  }
}

function redactValueByKey(key, value) {
  if (value == null) return value;
  if (typeof value === 'string') {
    if (key === 'url') return redactUrl(value);
    if (String(key).toLowerCase() === 'bodysnippet') {
      // Mask any bearer tokens or obvious token-like query params in the snippet
      let s = value;
      s = s.replace(/bearer\s+[^\s"']+/ig, 'Bearer ***');
      s = s.replace(/(access_token|id_token|refresh_token|token)=([^&\s"']+)/ig, '$1=***');
      return s;
    }
    return redactStringByKey(key, value);
  }
  if (Array.isArray(value)) {
    return value.map((v) => redactValueByKey(key, v));
  }
  if (isPlainObject(value)) {
    return redactObject(value);
  }
  return value;
}

function redactObject(obj) {
  const out = {};
  for (const k of Object.keys(obj || {})) {
    const v = obj[k];
    const lowerK = String(k).toLowerCase();
    if (SENSITIVE_KEYS.includes(lowerK)) {
      out[k] = redactBearer(v);
      continue;
    }
    out[k] = redactValueByKey(k, v);
  }
  return out;
}

function redactPayload(payload) {
  // Deep-redact known sensitive fields across the entry.

  // Avoid mutating the original entry.
  try {
    const clone = isPlainObject(payload) ? JSON.parse(JSON.stringify(payload)) : payload;
    if (isPlainObject(clone)) {
      return redactObject(clone);
    }
    return clone;
  } catch (_) {
    // Fallback: best-effort shallow redaction for common fields
    const safe = { ...(payload || {}) };
    if (safe.headers) {
      const headers = { ...safe.headers };
      for (const hk of Object.keys(headers)) {
        if (SENSITIVE_KEYS.includes(hk.toLowerCase())) {
          headers[hk] = redactBearer(headers[hk]);
        }
      }
      safe.headers = headers;
    }
    if (typeof safe.url === 'string') {
      safe.url = redactUrl(safe.url);
    }
    return safe;
  }
}

/**
 * Add a log entry to the shared buffer.
 * Each entry will be written as a JSON line to logs/k6-log.jsonl via handleSummary.
 */
export function logEvent(entry) {
  try {
    const payload = { ts: new Date().toISOString(), ...entry };
    const redacted = redactPayload(payload);
    __entries.push(redacted);
    // Emit a structured log line to stdout for cross-VU aggregation
    // Downstream, we filter lines starting with 'K6LOG:' into a .log file
    const consolePayload = { ...redacted };
    // Do not print bodies in console; keep them only in the summary file
    delete consolePayload.body;
    delete consolePayload.bodySnippet;
    console.log(`K6LOG: ${JSON.stringify(consolePayload)}`);
  } catch (e) {
    // Best effort; avoid throwing inside test execution
  }
}

/**
 * Build handleSummary outputs that write the aggregated entries
 * into a single project logfile without requiring k6/fs.
 * Optionally merge with other summary outputs via defaultOutputs.
 */
export function buildSummaryOutputs(defaultOutputs = {}) {
  const logfile = 'logs/k6-log.jsonl';
  const lines = __entries.map((e) => JSON.stringify(e)).join('\n');
  const content = lines ? `${lines}\n` : '';
  return { ...defaultOutputs, [logfile]: content };
}
