import http from 'k6/http';
import { check } from 'k6';
import { loadAuthTokens, buildDefaultHeaders, assertTokens } from '../../auth.js';
import { url, endpoints } from '../../utils/config.js';
import { logEvent, buildSummaryOutputs } from '../../utils/k6Logger.js';

// Build headers similar to buildAutodocketHeaders(defaultHeaders)
function buildCaseManagementHeaders(defaultHeaders) {
  return { ...defaultHeaders };
}

// Generate a unique client name/id using current datetime
function makeUniqueClient() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const dd = pad(now.getDate());
  const mm = pad(now.getMonth() + 1);
  const hh = pad(now.getHours());
  const min = pad(now.getMinutes());
  const ss = pad(now.getSeconds());
  const stamp = `${dd}${mm}${hh}${min}${ss}`; // DDMMhhmmss (for name uniqueness)
  const base = __ENV.CLIENT_BASE || 'APIK6';
  return {
  // clientName should also be DDMMhhmm with 'K6' appended (short format)
  clientName: `${dd}${mm}${hh}${min}K6`,
    // ID must be under 15 chars; use DDMMhhmm as requested
    clientId: `${dd}${mm}${hh}${min}`,
  };
}

// Allow overriding VUs and iterations from CLI via -e VUS=... -e ITERATIONS=...
const VUS = Number(__ENV.VUS || 5);
const ITERATIONS = Number(__ENV.ITERATIONS || 1);

export const options = {
  thresholds: {
    http_req_failed: ['rate<0.02'],
    'http_req_duration{endpoint:SaveClient}': ['p(95)<2000'],
    'http_req_duration{endpoint:SaveMatter}': ['p(95)<2000'],
  },
  // Equalized scenarios: 5 VUs for each endpoint, 1 iteration per VU
  scenarios: {
    save_client: {
      executor: 'per-vu-iterations',
      exec: 'execSaveClient',
      vus: VUS,
      iterations: ITERATIONS,
      tags: { endpoint: 'SaveClient' },
    },
    save_matter: {
      executor: 'per-vu-iterations',
      exec: 'execSaveMatter',
      vus: VUS,
      iterations: ITERATIONS,
      tags: { endpoint: 'SaveMatter' },
    },
  },
};

// Init stage: load tokens and prepare headers once
const __tokens = loadAuthTokens();
assertTokens(__tokens);
const __defaultHeaders = buildDefaultHeaders(__tokens);
// ...no custom counters; rely on native k6 checks only...

export function execSaveClient() {
  const headers = buildCaseManagementHeaders(__defaultHeaders);
  const reqUrl = `${url.CaseManagement_baseURL}${endpoints.SaveClient}`;

  const uniq = makeUniqueClient();
  const payload = {
    // clientName: uniq.clientName, // unique and dynamic
    // clientId: uniq.clientId,     // unique and dynamic
    clientName: "K6_Client1", // unique and dynamic
    clientId: "813",     // unique and dynamic
    clientNotes: 'LoadTestFromK6',
    clientStatusSysId: -1089,
    inActionType: 'I',
    standardPartySysId: 1223800,
    clientSysId: 12323,
    standardPartyId: 'R234',
    closeAllMatters: false,
    warnNewMatter: false,
    inUSerSysId: -1,
    companyId: 1,
  };

  logEvent({ type: 'request', endpoint: 'SaveClient', url: reqUrl, headers });
  const res = http.post(reqUrl, JSON.stringify(payload), { headers, tags: { endpoint: 'SaveClient' } });
  logEvent({ type: 'response', endpoint: 'SaveClient', status: res.status, headers: res.headers, bodySnippet: String(res.body||'').slice(0,500) });
  check(res, {
    'status is 200/201/204': (r) => [200,201,204].includes(r.status),
    'returns is_success true when 200': (r) => r.status === 200 ? (JSON.parse(r.body||'{}').is_success === true) : true,
  });
}

export function execSaveMatter() {
  const headers = buildCaseManagementHeaders(__defaultHeaders);
  const reqUrl = `${url.CaseManagement_baseURL}${endpoints.SaveMatter}`;

  // Use same unique generation approach
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const dd = pad(now.getDate());
  const mm = pad(now.getMonth() + 1);
  const hh = pad(now.getHours());
  const min = pad(now.getMinutes());
  const uniqShort = `${dd}${mm}${hh}${min}`; // DDMMhhmm

  const payload = {
    matterName: `APIK6_${uniqShort}`,
    matterId: uniqShort,
    statusSysID: -1089,
    notes: 'APIK6Client',
    inActionType: 'I',
    officeSysID: 10618,
    clientSysID: 440623,
    matterSysID: 203339,
    inUserSysID: -1,
    companyId: 1,
  };

  logEvent({ type: 'request', endpoint: 'SaveMatter', url: reqUrl, headers });
  const res = http.post(reqUrl, JSON.stringify(payload), { headers, tags: { endpoint: 'SaveMatter' } });
  logEvent({ type: 'response', endpoint: 'SaveMatter', status: res.status, headers: res.headers, bodySnippet: String(res.body||'').slice(0,500) });
  check(res, {
    'status is 200/201/204': (r) => [200,201,204].includes(r.status),
    'returns is_success true when 200': (r) => r.status === 200 ? (JSON.parse(r.body||'{}').is_success === true) : true,
  });
}

export function handleSummary() {
  return buildSummaryOutputs();
}

// Provide a simple scenario for this single endpoint
export default function() {
  // default to executing both for simple smoke; adjust as needed
  execSaveClient();
  execSaveMatter();
}
