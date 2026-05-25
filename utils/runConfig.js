// k6 run configuration: stages and thresholds, driven by env vars
// Load env vars with defaults
// VU target and stage durations
const TARGET = parseInt(__ENV.TARGET || '2', 10);
const RAMP_UP = __ENV.RAMP_UP || '10s';
const HOLD = __ENV.HOLD || '15s';
const RAMP_DOWN = __ENV.RAMP_DOWN || '5s';

// Thresholds (ms)
const OVERALL_P95_MS = parseInt(__ENV.OVERALL_P95_MS || '2000', 10);
const AUTODOCKET_P95_MS = parseInt(__ENV.AUTODOCKET_P95_MS || '1000', 10);
const MILANADATAEXPORT_P95_MS = parseInt(__ENV.MILANADATAEXPORT_P95_MS || '2000', 10);

export const options = {
  stages: [
    { duration: RAMP_UP, target: TARGET },
    { duration: HOLD, target: TARGET },
    { duration: RAMP_DOWN, target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    'http_req_duration': [`p(95)<${OVERALL_P95_MS}`],
    'http_req_duration{endpoint:AutoDocket_Accounts}': [`p(95)<${AUTODOCKET_P95_MS}`],
    // AutoDocket Account Setting endpoint threshold
    'http_req_duration{endpoint:AutoDocket_AccountSetting}': ['p(95)<1200'],
    // AutoDocket Accounts Identity endpoint threshold
    'http_req_duration{endpoint:AutoDocket_AccountsIdentity}': ['p(95)<1200'],
    // AutoDocket Attorney Email Domains endpoint threshold
    'http_req_duration{endpoint:AutoDocket_AttorneyEmailDomains}': ['p(95)<1200'],
    // AutoDocket Email Details endpoint threshold
    'http_req_duration{endpoint:AutoDocket_EmailDetails}': ['p(95)<1200'],
  // AutoDocket Email Body endpoint threshold
  'http_req_duration{endpoint:AutoDocket_EmailBody}': ['p(95)<1200'],
  // AutoDocket Email Attachments endpoint threshold
  'http_req_duration{endpoint:AutoDocket_EmailAttachments}': ['p(95)<1200'],
  // AutoDocket Email Activities endpoint threshold
  'http_req_duration{endpoint:AutoDocket_EmailActivities}': ['p(95)<1200'],
  // AutoDocket Case Mapping endpoint threshold
  'http_req_duration{endpoint:AutoDocket_AutoDocketCaseMapping}': ['p(95)<1200'],
    'http_req_duration{endpoint:MilanaDataExport_Judge}': [`p(95)<${MILANADATAEXPORT_P95_MS}`],
    // Endpoint-specific threshold for GetCases
    'http_req_duration{endpoint:MilanaDataExport_GetCases}': ['p(95)<2300'],
  },
};

// Reusable builder: create scenarios for AutoDocket endpoints with a given VUs and duration
export function createAutodocketScenarios(vusPerEndpoint = parseInt(__ENV.AUTODOCKET_VUS || '1', 10), duration = __ENV.AUTODOCKET_DURATION || '30s') {
  return {
    autodocketAccounts: {
      executor: 'constant-vus',
      vus: vusPerEndpoint,
      duration,
      exec: 'execAccounts',
    },
    autodocketAccountSetting: {
      executor: 'constant-vus',
      vus: vusPerEndpoint,
      duration,
      exec: 'execAccountSetting',
    },
    autodocketAccountsIdentity: {
      executor: 'constant-vus',
      vus: vusPerEndpoint,
      duration,
      exec: 'execAccountsIdentity',
    },
    autodocketAttorneyEmailDomains: {
      executor: 'constant-vus',
      vus: vusPerEndpoint,
      duration,
      exec: 'execAttorneyEmailDomains',
    },
    autodocketEmailDetails: {
      executor: 'constant-vus',
      vus: vusPerEndpoint,
      duration,
      exec: 'execEmailDetails',
    },
    autodocketEmailBody: {
      executor: 'constant-vus',
      vus: vusPerEndpoint,
      duration,
      exec: 'execEmailBody',
    },
    autodocketEmailAttachments: {
      executor: 'constant-vus',
      vus: vusPerEndpoint,
      duration,
      exec: 'execEmailAttachments',
    },
    autodocketEmailActivities: {
      executor: 'constant-vus',
      vus: vusPerEndpoint,
      duration,
      exec: 'execEmailActivities',
    },
    autodocketCaseMapping: {
      executor: 'constant-vus',
      vus: vusPerEndpoint,
      duration,
      exec: 'execAutoDocketCaseMapping',
    },
  };
}

// Accept a total VU count and distribute evenly across the endpoints (min 1 VU each)
export function createAutodocketScenariosWithTotal(totalVus = parseInt(__ENV.AUTODOCKET_TOTAL_VUS || '5', 10), duration = __ENV.AUTODOCKET_DURATION || '30s') {
  const endpointsCount = 8; // + AutoDocket_AutoDocketCaseMapping
  let vusPerEndpoint = Math.max(1, Math.floor(totalVus / endpointsCount));
  // If not divisible, some remainder VUs can be handled later; for simplicity we keep equal split
  return createAutodocketScenarios(vusPerEndpoint, duration);
}

// Builder to guarantee equal number of requests per endpoint using per-vu-iterations
// Total requests per endpoint = vusPerEndpoint * iterationsPerVu
export function createAutodocketScenariosFixedIterations(
  iterationsPerVu = parseInt(__ENV.AUTODOCKET_ITERS_PER_VU || '10', 10),
  vusPerEndpoint = parseInt(__ENV.AUTODOCKET_VUS || '2', 10),
  maxDuration = __ENV.AUTODOCKET_MAX_DURATION || '10m',
) {
  return {
    autodocketAccounts: {
      executor: 'per-vu-iterations',
      vus: vusPerEndpoint,
      iterations: iterationsPerVu,
      maxDuration,
      exec: 'execAccounts',
    },
    autodocketAccountSetting: {
      executor: 'per-vu-iterations',
      vus: vusPerEndpoint,
      iterations: iterationsPerVu,
      maxDuration,
      exec: 'execAccountSetting',
    },
    autodocketAccountsIdentity: {
      executor: 'per-vu-iterations',
      vus: vusPerEndpoint,
      iterations: iterationsPerVu,
      maxDuration,
      exec: 'execAccountsIdentity',
    },
    autodocketAttorneyEmailDomains: {
      executor: 'per-vu-iterations',
      vus: vusPerEndpoint,
      iterations: iterationsPerVu,
      maxDuration,
      exec: 'execAttorneyEmailDomains',
    },
    autodocketEmailDetails: {
      executor: 'per-vu-iterations',
      vus: vusPerEndpoint,
      iterations: iterationsPerVu,
      maxDuration,
      exec: 'execEmailDetails',
    },
    autodocketEmailBody: {
      executor: 'per-vu-iterations',
      vus: vusPerEndpoint,
      iterations: iterationsPerVu,
      maxDuration,
      exec: 'execEmailBody',
    },
    autodocketEmailAttachments: {
      executor: 'per-vu-iterations',
      vus: vusPerEndpoint,
      iterations: iterationsPerVu,
      maxDuration,
      exec: 'execEmailAttachments',
    },
    autodocketEmailActivities: {
      executor: 'per-vu-iterations',
      vus: vusPerEndpoint,
      iterations: iterationsPerVu,
      maxDuration,
      exec: 'execEmailActivities',
    },
    autodocketCaseMapping: {
      executor: 'per-vu-iterations',
      vus: vusPerEndpoint,
      iterations: iterationsPerVu,
      maxDuration,
      exec: 'execAutoDocketCaseMapping',
    },
  };
}
