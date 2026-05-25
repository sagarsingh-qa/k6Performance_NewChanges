import http from 'k6/http';
import { check } from 'k6';
import { loadAuthTokens, buildDefaultHeaders, assertTokens } from './auth.js';
import { url, endpoints } from './utils/config.js';
import { logEvent, buildSummaryOutputs } from './utils/k6Logger.js';

// Build headers similar to buildAutodocketHeaders(defaultHeaders): include Authorization and x-auth
function buildCaseManagementHeaders(defaultHeaders) {
  return { ...defaultHeaders };
}

// Generate a 4-char alphanumeric case extension (never duplicates in a run) and title with DDMMYY
const usedCaseExtensions = new Set();
function makeCaseAuto() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let ext;
  do {
    ext = Array.from({length: 4}, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  } while (usedCaseExtensions.has(ext));
  usedCaseExtensions.add(ext);
  const now = new Date();
  const pad = n => String(n).padStart(2, '0');
  const dd = pad(now.getDate());
  const mm = pad(now.getMonth() + 1);
  const yy = String(now.getFullYear()).slice(-2);
  return {
    caseExtention: ext,
    caseTitle: `K6_Case_${dd}${mm}${yy}_${ext}`,
  };
}

// Allow overriding VUs and iterations from CLI via env
const VUS = Number(__ENV.VUS || 5);
const ITERATIONS = Number(__ENV.ITERATIONS || 1);

export const options = {
  thresholds: {
    http_req_failed: ['rate<0.02'],
    'http_req_duration{endpoint:CaseInformation}': ['p(95)<3000'],
  },
  scenarios: {
    case_information: {
      executor: 'per-vu-iterations',
      exec: 'execCaseInformation',
      vus: VUS,
      iterations: ITERATIONS,
      tags: { endpoint: 'CaseInformation' },
    },
  },
};

// Init: load tokens and default headers
const __tokens = loadAuthTokens();
assertTokens(__tokens);
const __defaultHeaders = buildDefaultHeaders(__tokens);

export function execCaseInformation() {
  const headers = buildCaseManagementHeaders(__defaultHeaders);
  const reqUrl = `${url.CaseManagement_baseURL}${endpoints.CaseInformation}`;

  const auto = makeCaseAuto();
  const payload = {
    willDocketAndEventsUpdate: false,
    caseId: '9807.1',
    caseExtention: auto.caseExtention,
    clientSysId: 532248, //QA: 439904, Prod: 532248
    inMatterSysID: 22285121, // QA: 2004905, Prod: 22285121
    caseLocationSysId: 123, // QA: 352, Prod: 123
    divisionSysId: 0,
    caseSummaryNavigationUrl: null,
    crJurisdictionID: '$AL:13TH',
    inActionType: 'I',
    caseSysId: 0,
    isCustomCourtRuleSet: false,
    caseTitle: auto.caseTitle,
    courtCaseNumber: null,
    jurisdiction: 7297,
    docketingOfficeSysId: null,
    docketDirectEnabled: false,
    inStatusSysId: 1,
    inUserSysID: -1,
    companyId: 1,
    returnCode: 0,
    milanaDefaultCaseCustomField8: null,
    milanaDefaultCaseCustomField2: 'DefaultValue for FieldID: 2',
    milanaDefaultCaseCustomField6: null,
    milanaDefaultCaseCustomField7: '89',
    milanaDefaultCaseCustomField5: '4',
    milanaDefaultCaseCustomField4: '001',
    milanaDefaultCaseCustomField9: '94',
    milanaDefaultCaseCustomField11: '41,42,146',
    milanaDefaultCaseCustomField1: 'MY',
  };

  logEvent({ type: 'request', endpoint: 'CaseInformation', url: reqUrl, headers });
  const res = http.post(reqUrl, JSON.stringify(payload), { headers, tags: { endpoint: 'CaseInformation' } });
  logEvent({ type: 'response', endpoint: 'CaseInformation', status: res.status, headers: res.headers, bodySnippet: String(res.body||'').slice(0,500) });

  check(res, {
    'status is 200/201/204': (r) => [200, 201, 204].includes(r.status),
    'is_success true when 200': (r) => r.status === 200 ? (JSON.parse(r.body || '{}').is_success === true) : true,
  });
}

export function handleSummary() {
  return buildSummaryOutputs();
}

export default function () {
  execCaseInformation();
}
