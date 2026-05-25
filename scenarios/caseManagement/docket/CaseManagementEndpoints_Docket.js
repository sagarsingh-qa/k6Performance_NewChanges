// Embedded SaveEvents payload from docket_save_events.json
const SAVE_EVENTS_PAYLOAD = {
  "Events": [
    // ... All event objects from docket_save_events.json (lines 1-4475) ...
  ],
  "CompanyId": 1,
  "DocketSysID": 2045918,
  "Entity": "docket",
  "InUserSysID": -2,
  "activateDocket": true,
  "manualEvents": [],
  "OmittedEvents": []
};
// Sequential flow: Save Docket → SaveEvents → DefaultReminders
export function execCreateDocketFlow() {
  // Step 1: Save Docket
  console.log('--- Step 1: SaveDocketInformation ---');
  execSaveDocketInformation();
  // Step 2: SaveEvents
  console.log('--- Step 2: SaveEvents ---');
  execSaveEvents();
  // Step 3: DefaultReminders
  console.log('--- Step 3: DocketEventDefaultReminders ---');
  execDocketEventDefaultReminders();
}
import http from 'k6/http';
import { check } from 'k6';
import { loadAuthTokens, buildDefaultHeaders, assertTokens } from '../../../auth.js';
import { url, endpoints } from '../../../utils/config.js';
import { logEvent } from '../../../utils/k6Logger.js';

// Build headers similar to buildAutodocketHeaders(defaultHeaders)
function buildCaseManagementHeaders(defaultHeaders) {
  // Pass through Authorization and x-auth from default headers
  const { Authorization, 'x-auth': xauth, ...rest } = defaultHeaders;
  return {
    ...rest,
    Authorization,
    'x-auth': xauth,
    'Content-Type': 'application/json',
  };
}

// Simple UUID v4 generator for random docketGroupID
function generateUuidV4() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

const VUS = Number(__ENV.VUS || 1);
const ITERATIONS = Number(__ENV.ITERATIONS || 1);

export const options = {
  thresholds: {
    http_req_failed: ['rate<0.02'],
    'http_req_duration{endpoint:CaseInformation}': ['p(95)<3000'],
    'http_req_duration{endpoint:CaseInformation_Docket_SaveEvent}': ['p(95)<3000'],
    'http_req_duration{endpoint:CaseInformation_DocketEventDefaultReminders}': ['p(95)<6000'],
  },
  scenarios: {
    create_docket_flow: {
      executor: 'per-vu-iterations',
      exec: 'execCreateDocketFlow',
      vus: VUS,
      iterations: ITERATIONS,
      tags: { endpoint: 'CreateDocketFlow' },
    },
  },
};

const __tokens = loadAuthTokens();
assertTokens(__tokens);
const __defaultHeaders = buildDefaultHeaders(__tokens);

// Collect endpoint responses for summary logging
const RESPONSE_LOGS = [];
// Persisted state for chaining endpoints
let LAST_DOCKET_SYS_ID = null;

// (SaveEvents removed in revert)
// SaveEvents endpoint using LAST_DOCKET_SYS_ID
export function execSaveEvents() {
  const headers = buildCaseManagementHeaders(__defaultHeaders);
  const reqUrl = `${url.CaseManagement_baseURL}${endpoints.CaseInformation_Docket_SaveEvent || 'Docket/SaveEvents'}`;

  if (!LAST_DOCKET_SYS_ID) {
    logEvent({ type: 'info', endpoint: 'CaseInformation_Docket_SaveEvent', message: 'No LAST_DOCKET_SYS_ID available; run SaveDocketInformation first.' });
  }
  const dct = LAST_DOCKET_SYS_ID || Number(__ENV.DOCKET_SYS_ID || 0);

  // Deep copy the global payload and replace DocketSysId fields
  let payload = JSON.parse(JSON.stringify(SAVE_EVENTS_PAYLOAD));
  if (Array.isArray(payload.Events)) {
    payload.Events = payload.Events.map(ev => ({ ...ev, DocketSysId: dct }));
  }
  if ('DocketSysID' in payload) {
    payload.DocketSysID = dct;
  }

  // Log the full payload for debugging
  console.log('Payload sent to SaveEvents:', JSON.stringify(payload, null, 2));
  logEvent({ type: 'request', endpoint: 'CaseInformation_Docket_SaveEvent', url: reqUrl, headers });
  const res = http.post(reqUrl, JSON.stringify(payload), { headers, tags: { endpoint: 'CaseInformation_Docket_SaveEvent' } });
  logEvent({ type: 'response', endpoint: 'CaseInformation_Docket_SaveEvent', status: res.status, headers: res.headers, bodySnippet: String(res.body||'').slice(0,500) });
  RESPONSE_LOGS.push({ endpoint: 'CaseInformation_Docket_SaveEvent', status: res.status, headers: res.headers, body: String(res.body||'') });

  try {
    const pretty = JSON.stringify(JSON.parse(res.body || '{}'), null, 2);
    console.log('API Response Body (SaveEvents):\n' + pretty);
  } catch (_) {
    console.log('API Response Body (SaveEvents): ' + String(res.body || ''));
  }

  try {
    const parsed = JSON.parse(res.body || '{}');
    const summary = {
      status: res.status,
      is_success: parsed?.is_success,
      message: parsed?.message,
      docketSysId: parsed?.content?.docketSysID || parsed?.content?.docketSysId,
      eventCount: Array.isArray(parsed?.content?.events) ? parsed.content.events.length : 0,
    };
    console.log('Summary (SaveEvents): ' + JSON.stringify(summary));
  } catch (_) {}

  check(res, {
    'status is 200/201/204 (SaveEvents)': (r) => [200, 201, 204].includes(r.status),
  });
}

export function execSaveDocketInformation() {
  const headers = buildCaseManagementHeaders(__defaultHeaders);
  const reqUrl = `${url.CaseManagement_baseURL}${endpoints.Docket_SaveDocketInformation || 'Docket/SaveDocketInformation'}`;

  const payload = {
    CaseSysId: Number(__ENV.CASE_SYS_ID || 23712710),
    crJurisdictionID: '$CA:LACEQA',
    keyCode: '$TR',
    DocketTitle: 'Date of trial.',
    inDocumentNumber: null,
    TriggerDate: 'Thu Feb 26 2026',
    DateTypeSysId: null,
    inStatusSysID: 1,
    inPriority: 1,
    CaseLocSysId: 352,
    CompanyId: 1,
    inUserSysId: -1,
    isCustomCourtRuleSet: false,
    InActionType: 'I',
    inBarcode: '',
    DocketSysId: 0,
    keyCodeDescription: 'Date of trial.',
    docketGroupID: __ENV.DOCKET_GROUP_ID || generateUuidV4(),
    purgeId: true,
    isTriggerEventOnly: false,
    isTriggerDateModified: false,
    isDocketFact: false,
    MilanaDefaultDocketCustomField1: 'Test Text Field',
    MilanaDefaultDocketCustomField2: null,
    MilanaDefaultDocketCustomField3: '123456',
    MilanaDefaultDocketCustomField4: null,
    MilanaDefaultDocketCustomField5: '180',
    MilanaDefaultDocketCustomField6: null,
    MilanaDefaultDocketCustomField7: null,
    MilanaDefaultDocketCustomField8: null,
    MilanaDefaultDocketCustomField9: '134,135',
    MilanaDefaultDocketCustomField10: null,
    MilanaDefaultDocketCustomField11: null,
    MilanaDefaultDocketCustomField12: null,
  };

  logEvent({ type: 'request', endpoint: 'CaseInformation', url: reqUrl, headers });
  const res = http.post(reqUrl, JSON.stringify(payload), { headers, tags: { endpoint: 'CaseInformation' } });
  logEvent({ type: 'response', endpoint: 'CaseInformation', status: res.status, headers: res.headers, bodySnippet: String(res.body||'').slice(0,500) });
  RESPONSE_LOGS.push({ endpoint: 'CaseInformation', status: res.status, headers: res.headers, body: String(res.body||'') });

  // Readable parsed summary
  try {
    const parsed = JSON.parse(res.body || '{}');
    const info = { is_success: parsed?.is_success, message: parsed?.message, docketSysId: parsed?.content?.docketSysId };
    // Store docketSysId for use in subsequent endpoints
    if (parsed?.is_success && parsed?.content?.docketSysId) {
      LAST_DOCKET_SYS_ID = parsed.content.docketSysId;
    }
    logEvent({ type: 'info', endpoint: 'CaseInformation', message: `parsed=${JSON.stringify(info)}` });
  } catch (_) {
    logEvent({ type: 'info', endpoint: 'CaseInformation', message: `raw=${String(res.body||'').slice(0,200)}` });
  }

  // Print the full API response clearly
  try {
    const pretty = JSON.stringify(JSON.parse(res.body || '{}'), null, 2);
    console.log('API Response Body (SaveDocketInformation):\n' + pretty);
  } catch (_) {
    console.log('API Response Body (SaveDocketInformation): ' + String(res.body || ''));
  }

  // Also print a concise one-line summary for quick scanning
  try {
    const parsed = JSON.parse(res.body || '{}');
    const summary = {
      status: res.status,
      is_success: parsed?.is_success,
      message: parsed?.message,
      docketSysId: parsed?.content?.docketSysId,
    };
    console.log('Summary (SaveDocketInformation): ' + JSON.stringify(summary));
    if (LAST_DOCKET_SYS_ID) {
      console.log('Saved docketSysId for subsequent endpoints: ' + LAST_DOCKET_SYS_ID);
    }
  } catch (_) {}

  check(res, {
    'status is 200/201/204': (r) => [200, 201, 204].includes(r.status),
    'is_success true when 200': (r) => r.status === 200 ? (JSON.parse(r.body || '{}').is_success === true) : true,
  });
}

// Default Reminders endpoint using LAST_DOCKET_SYS_ID
export function execDocketEventDefaultReminders() {
  const headers = buildCaseManagementHeaders(__defaultHeaders);
  const reqUrl = `${url.CaseManagement_baseURL}${endpoints.CaseInformation_DocketEventDefaultReminders || 'Event/DocketEventDefaultReminders'}`;

  if (!LAST_DOCKET_SYS_ID) {
    logEvent({ type: 'info', endpoint: 'CaseInformation_DocketEventDefaultReminders', message: 'No LAST_DOCKET_SYS_ID available; run SaveDocketInformation first.' });
  }

  const dct = LAST_DOCKET_SYS_ID || Number(__ENV.DOCKET_SYS_ID || 0);

  // Embedded payload from Docket_Event_DefaultReminders.json
  const DEFAULT_REMINDERS_PAYLOAD = {
    "DctSysId": 2045918,
    "RecurringEvents": [
      { "EventSysId": 24786893, "NewEventStartdate": "2026-02-26", "NewEventEnddate": "2026-02-26" },
      { "EventSysId": 24786894, "NewEventStartdate": "2026-03-30", "NewEventEnddate": "2026-03-30" },
      { "EventSysId": 24786895, "NewEventStartdate": "2026-03-02", "NewEventEnddate": "2026-03-02" },
      { "EventSysId": 24786896, "NewEventStartdate": "2026-02-25", "NewEventEnddate": "2026-02-25" },
      { "EventSysId": 24786897, "NewEventStartdate": "2026-02-25", "NewEventEnddate": "2026-02-25" },
      { "EventSysId": 24786898, "NewEventStartdate": "2026-02-25", "NewEventEnddate": "2026-02-25" },
      { "EventSysId": 24786899, "NewEventStartdate": "2026-02-25", "NewEventEnddate": "2026-02-25" },
      { "EventSysId": 24786900, "NewEventStartdate": "2026-02-24", "NewEventEnddate": "2026-02-24" },
      { "EventSysId": 24786901, "NewEventStartdate": "2026-02-20", "NewEventEnddate": "2026-02-20" },
      { "EventSysId": 24786902, "NewEventStartdate": "2026-02-20", "NewEventEnddate": "2026-02-20" },
      { "EventSysId": 24786903, "NewEventStartdate": "2026-02-20", "NewEventEnddate": "2026-02-20" },
      { "EventSysId": 24786904, "NewEventStartdate": "2026-02-20", "NewEventEnddate": "2026-02-20" },
      { "EventSysId": 24786905, "NewEventStartdate": "2026-02-19", "NewEventEnddate": "2026-02-19" },
      { "EventSysId": 24786906, "NewEventStartdate": "2026-02-19", "NewEventEnddate": "2026-02-19" },
      { "EventSysId": 24786907, "NewEventStartdate": "2026-02-19", "NewEventEnddate": "2026-02-19" },
      { "EventSysId": 24786908, "NewEventStartdate": "2026-02-19", "NewEventEnddate": "2026-02-19" },
      { "EventSysId": 24786909, "NewEventStartdate": "2026-02-13", "NewEventEnddate": "2026-02-13" },
      { "EventSysId": 24786910, "NewEventStartdate": "2026-02-13", "NewEventEnddate": "2026-02-13" },
      { "EventSysId": 24786911, "NewEventStartdate": "2026-02-11", "NewEventEnddate": "2026-02-11" },
      { "EventSysId": 24786912, "NewEventStartdate": "2026-02-11", "NewEventEnddate": "2026-02-11" },
      { "EventSysId": 24786913, "NewEventStartdate": "2026-02-11", "NewEventEnddate": "2026-02-11" },
      { "EventSysId": 24786914, "NewEventStartdate": "2026-02-11", "NewEventEnddate": "2026-02-11" },
      { "EventSysId": 24786915, "NewEventStartdate": "2026-02-11", "NewEventEnddate": "2026-02-11" },
      { "EventSysId": 24786916, "NewEventStartdate": "2026-02-11", "NewEventEnddate": "2026-02-11" },
      { "EventSysId": 24786917, "NewEventStartdate": "2026-02-11", "NewEventEnddate": "2026-02-11" },
      { "EventSysId": 24786918, "NewEventStartdate": "2026-02-11", "NewEventEnddate": "2026-02-11" },
      { "EventSysId": 24786919, "NewEventStartdate": "2026-02-10", "NewEventEnddate": "2026-02-10" },
      { "EventSysId": 24786920, "NewEventStartdate": "2026-02-06", "NewEventEnddate": "2026-02-06" },
      { "EventSysId": 24786921, "NewEventStartdate": "2026-02-06", "NewEventEnddate": "2026-02-06" },
      { "EventSysId": 24786922, "NewEventStartdate": "2026-02-06", "NewEventEnddate": "2026-02-06" },
      { "EventSysId": 24786923, "NewEventStartdate": "2026-02-06", "NewEventEnddate": "2026-02-06" },
      { "EventSysId": 24786924, "NewEventStartdate": "2026-02-06", "NewEventEnddate": "2026-02-06" },
      { "EventSysId": 24786925, "NewEventStartdate": "2026-02-06", "NewEventEnddate": "2026-02-06" },
      { "EventSysId": 24786926, "NewEventStartdate": "2026-02-04", "NewEventEnddate": "2026-02-04" },
      { "EventSysId": 24786927, "NewEventStartdate": "2026-01-30", "NewEventEnddate": "2026-01-30" },
      { "EventSysId": 24786928, "NewEventStartdate": "2026-01-30", "NewEventEnddate": "2026-01-30" },
      { "EventSysId": 24786929, "NewEventStartdate": "2026-01-30", "NewEventEnddate": "2026-01-30" },
      { "EventSysId": 24786930, "NewEventStartdate": "2026-01-27", "NewEventEnddate": "2026-01-27" },
      { "EventSysId": 24786931, "NewEventStartdate": "2026-01-27", "NewEventEnddate": "2026-01-27" },
      { "EventSysId": 24786932, "NewEventStartdate": "2026-01-27", "NewEventEnddate": "2026-01-27" },
      { "EventSysId": 24786933, "NewEventStartdate": "2026-01-27", "NewEventEnddate": "2026-01-27" },
      { "EventSysId": 24786934, "NewEventStartdate": "2026-01-27", "NewEventEnddate": "2026-01-27" },
      { "EventSysId": 24786935, "NewEventStartdate": "2026-01-27", "NewEventEnddate": "2026-01-27" },
      { "EventSysId": 24786936, "NewEventStartdate": "2026-01-22", "NewEventEnddate": "2026-01-22" },
      { "EventSysId": 24786937, "NewEventStartdate": "2026-01-16", "NewEventEnddate": "2026-01-16" },
      { "EventSysId": 24786938, "NewEventStartdate": "2026-01-16", "NewEventEnddate": "2026-01-16" },
      { "EventSysId": 24786939, "NewEventStartdate": "2026-01-07", "NewEventEnddate": "2026-01-07" },
      { "EventSysId": 24786940, "NewEventStartdate": "2025-12-26", "NewEventEnddate": "2025-12-26" },
      { "EventSysId": 24786941, "NewEventStartdate": "2025-12-26", "NewEventEnddate": "2025-12-26" },
      { "EventSysId": 24786942, "NewEventStartdate": "2025-12-18", "NewEventEnddate": "2025-12-18" },
      { "EventSysId": 24786943, "NewEventStartdate": "2025-11-26", "NewEventEnddate": "2025-11-26" },
      { "EventSysId": 24786944, "NewEventStartdate": "2025-05-23", "NewEventEnddate": "2025-05-23" },
      { "EventSysId": 24786945, "NewEventStartdate": "2026-02-17", "NewEventEnddate": "2026-02-17" },
      { "EventSysId": 24786946, "NewEventStartdate": "2026-01-22", "NewEventEnddate": "2026-01-22" },
      { "EventSysId": 24786947, "NewEventStartdate": "2026-01-20", "NewEventEnddate": "2026-01-20" },
      { "EventSysId": 24786948, "NewEventStartdate": "2026-01-20", "NewEventEnddate": "2026-01-20" },
      { "EventSysId": 24786949, "NewEventStartdate": "2026-01-16", "NewEventEnddate": "2026-01-16" },
      { "EventSysId": 24786950, "NewEventStartdate": "2026-01-12", "NewEventEnddate": "2026-01-12" },
      { "EventSysId": 24786951, "NewEventStartdate": "2026-01-02", "NewEventEnddate": "2026-01-02" },
      { "EventSysId": 24786952, "NewEventStartdate": "2026-02-11", "NewEventEnddate": "2026-02-11" },
      { "EventSysId": 24786953, "NewEventStartdate": "2026-01-20", "NewEventEnddate": "2026-01-20" },
      { "EventSysId": 24786954, "NewEventStartdate": "2026-01-16", "NewEventEnddate": "2026-01-16" },
      { "EventSysId": 24786955, "NewEventStartdate": "2026-01-15", "NewEventEnddate": "2026-01-15" },
      { "EventSysId": 24786956, "NewEventStartdate": "2026-01-15", "NewEventEnddate": "2026-01-15" },
      { "EventSysId": 24786957, "NewEventStartdate": "2026-01-09", "NewEventEnddate": "2026-01-09" },
      { "EventSysId": 24786958, "NewEventStartdate": "2026-01-02", "NewEventEnddate": "2026-01-02" },
      { "EventSysId": 24786959, "NewEventStartdate": "2025-12-31", "NewEventEnddate": "2025-12-31" },
      { "EventSysId": 24786960, "NewEventStartdate": "2026-02-11", "NewEventEnddate": "2026-02-11" },
      { "EventSysId": 24786961, "NewEventStartdate": "2026-01-30", "NewEventEnddate": "2026-01-30" },
      { "EventSysId": 24786962, "NewEventStartdate": "2026-01-30", "NewEventEnddate": "2026-01-30" },
      { "EventSysId": 24786963, "NewEventStartdate": "2026-01-27", "NewEventEnddate": "2026-01-27" },
      { "EventSysId": 24786964, "NewEventStartdate": "2026-01-27", "NewEventEnddate": "2026-01-27" },
      { "EventSysId": 24786965, "NewEventStartdate": "2026-01-27", "NewEventEnddate": "2026-01-27" },
      { "EventSysId": 24786966, "NewEventStartdate": "2026-01-22", "NewEventEnddate": "2026-01-22" },
      { "EventSysId": 24786967, "NewEventStartdate": "2026-01-22", "NewEventEnddate": "2026-01-22" },
      { "EventSysId": 24786968, "NewEventStartdate": "2026-01-22", "NewEventEnddate": "2026-01-22" },
      { "EventSysId": 24786969, "NewEventStartdate": "2026-01-22", "NewEventEnddate": "2026-01-22" },
      { "EventSysId": 24786970, "NewEventStartdate": "2026-01-12", "NewEventEnddate": "2026-01-12" },
      { "EventSysId": 24786971, "NewEventStartdate": "2026-01-12", "NewEventEnddate": "2026-01-12" },
      { "EventSysId": 24786972, "NewEventStartdate": "2026-01-22", "NewEventEnddate": "2026-01-22" },
      { "EventSysId": 24786973, "NewEventStartdate": "2026-01-20", "NewEventEnddate": "2026-01-20" },
      { "EventSysId": 24786974, "NewEventStartdate": "2026-01-16", "NewEventEnddate": "2026-01-16" },
      { "EventSysId": 24786975, "NewEventStartdate": "2026-01-12", "NewEventEnddate": "2026-01-12" },
      { "EventSysId": 24786976, "NewEventStartdate": "2026-01-02", "NewEventEnddate": "2026-01-02" },
      { "EventSysId": 24786977, "NewEventStartdate": "2026-02-11", "NewEventEnddate": "2026-02-11" },
      { "EventSysId": 24786978, "NewEventStartdate": "2026-02-06", "NewEventEnddate": "2026-02-06" },
      { "EventSysId": 24786979, "NewEventStartdate": "2026-02-04", "NewEventEnddate": "2026-02-04" },
      { "EventSysId": 24786980, "NewEventStartdate": "2026-01-30", "NewEventEnddate": "2026-01-30" },
      { "EventSysId": 24786981, "NewEventStartdate": "2026-01-27", "NewEventEnddate": "2026-01-27" },
      { "EventSysId": 24786982, "NewEventStartdate": "2026-01-16", "NewEventEnddate": "2026-01-16" },
      { "EventSysId": 24786983, "NewEventStartdate": "2026-01-27", "NewEventEnddate": "2026-01-27" },
      { "EventSysId": 24786984, "NewEventStartdate": "2026-01-16", "NewEventEnddate": "2026-01-16" },
      { "EventSysId": 24786985, "NewEventStartdate": "2026-01-15", "NewEventEnddate": "2026-01-15" },
      { "EventSysId": 24786986, "NewEventStartdate": "2026-01-12", "NewEventEnddate": "2026-01-12" },
      { "EventSysId": 24786987, "NewEventStartdate": "2026-01-12", "NewEventEnddate": "2026-01-12" },
      { "EventSysId": 24786988, "NewEventStartdate": "2026-01-12", "NewEventEnddate": "2026-01-12" },
      { "EventSysId": 24786989, "NewEventStartdate": "2026-01-07", "NewEventEnddate": "2026-01-07" },
      { "EventSysId": 24786990, "NewEventStartdate": "2026-01-07", "NewEventEnddate": "2026-01-07" },
      { "EventSysId": 24786991, "NewEventStartdate": "2026-01-07", "NewEventEnddate": "2026-01-07" },
      { "EventSysId": 24786992, "NewEventStartdate": "2026-01-07", "NewEventEnddate": "2026-01-07" },
      { "EventSysId": 24786993, "NewEventStartdate": "2025-12-26", "NewEventEnddate": "2025-12-26" },
      { "EventSysId": 24786994, "NewEventStartdate": "2025-12-26", "NewEventEnddate": "2025-12-26" },
      { "EventSysId": 24786995, "NewEventStartdate": "2025-12-26", "NewEventEnddate": "2025-12-26" },
      { "EventSysId": 24786996, "NewEventStartdate": "2025-12-26", "NewEventEnddate": "2025-12-26" },
      { "EventSysId": 24786997, "NewEventStartdate": "2025-12-26", "NewEventEnddate": "2025-12-26" },
      { "EventSysId": 24786998, "NewEventStartdate": "2025-12-26", "NewEventEnddate": "2025-12-26" },
      { "EventSysId": 24786999, "NewEventStartdate": "2025-12-26", "NewEventEnddate": "2025-12-26" },
      { "EventSysId": 24787000, "NewEventStartdate": "2025-12-23", "NewEventEnddate": "2025-12-23" },
      { "EventSysId": 24787001, "NewEventStartdate": "2025-12-23", "NewEventEnddate": "2025-12-23" },
      { "EventSysId": 24787002, "NewEventStartdate": "2025-12-23", "NewEventEnddate": "2025-12-23" },
      { "EventSysId": 24787003, "NewEventStartdate": "2025-12-18", "NewEventEnddate": "2025-12-18" },
      { "EventSysId": 24787004, "NewEventStartdate": "2025-12-18", "NewEventEnddate": "2025-12-18" },
      { "EventSysId": 24787005, "NewEventStartdate": "2025-12-18", "NewEventEnddate": "2025-12-18" },
      { "EventSysId": 24787006, "NewEventStartdate": "2025-12-08", "NewEventEnddate": "2025-12-08" },
      { "EventSysId": 24787007, "NewEventStartdate": "2025-12-08", "NewEventEnddate": "2025-12-08" },
      { "EventSysId": 24787008, "NewEventStartdate": "2025-12-08", "NewEventEnddate": "2025-12-08" },
      { "EventSysId": 24787009, "NewEventStartdate": "2025-11-21", "NewEventEnddate": "2025-11-21" },
      { "EventSysId": 24787010, "NewEventStartdate": "2026-01-07", "NewEventEnddate": "2026-01-07" },
      { "EventSysId": 24787011, "NewEventStartdate": "2026-01-05", "NewEventEnddate": "2026-01-05" },
      { "EventSysId": 24787036, "NewEventStartdate": "2026-01-27", "NewEventEnddate": "2026-01-27" },
      { "EventSysId": 24787035, "NewEventStartdate": "2026-01-07", "NewEventEnddate": "2026-01-07" },
      { "EventSysId": 24787034, "NewEventStartdate": "2026-01-16", "NewEventEnddate": "2026-01-16" },
      { "EventSysId": 24787033, "NewEventStartdate": "2026-01-26", "NewEventEnddate": "2026-01-26" },
      { "EventSysId": 24787032, "NewEventStartdate": "2025-12-12", "NewEventEnddate": "2025-12-12" },
      { "EventSysId": 24787031, "NewEventStartdate": "2025-12-12", "NewEventEnddate": "2025-12-12" },
      { "EventSysId": 24787030, "NewEventStartdate": "2025-12-17", "NewEventEnddate": "2025-12-17" },
      { "EventSysId": 24787029, "NewEventStartdate": "2025-12-23", "NewEventEnddate": "2025-12-23" },
      { "EventSysId": 24787028, "NewEventStartdate": "2025-12-26", "NewEventEnddate": "2025-12-26" },
      { "EventSysId": 24787027, "NewEventStartdate": "2025-12-30", "NewEventEnddate": "2025-12-30" },
      { "EventSysId": 24787026, "NewEventStartdate": "2025-12-31", "NewEventEnddate": "2025-12-31" },
      { "EventSysId": 24787025, "NewEventStartdate": "2026-01-02", "NewEventEnddate": "2026-01-02" },
      { "EventSysId": 24787024, "NewEventStartdate": "2026-01-02", "NewEventEnddate": "2026-01-02" },
      { "EventSysId": 24787023, "NewEventStartdate": "2026-01-27", "NewEventEnddate": "2026-01-27" },
      { "EventSysId": 24787022, "NewEventStartdate": "2025-05-23", "NewEventEnddate": "2025-05-23" },
      { "EventSysId": 24787021, "NewEventStartdate": "2025-10-17", "NewEventEnddate": "2025-10-17" },
      { "EventSysId": 24787020, "NewEventStartdate": "2025-10-17", "NewEventEnddate": "2025-10-17" },
      { "EventSysId": 24787019, "NewEventStartdate": "2025-10-28", "NewEventEnddate": "2025-10-28" },
      { "EventSysId": 24787018, "NewEventStartdate": "2025-10-31", "NewEventEnddate": "2025-10-31" },
      { "EventSysId": 24787017, "NewEventStartdate": "2025-11-05", "NewEventEnddate": "2025-11-05" },
      { "EventSysId": 24787016, "NewEventStartdate": "2025-11-07", "NewEventEnddate": "2025-11-07" },
      { "EventSysId": 24787015, "NewEventStartdate": "2026-01-27", "NewEventEnddate": "2026-01-27" },
      { "EventSysId": 24787014, "NewEventStartdate": "2025-12-18", "NewEventEnddate": "2025-12-18" },
      { "EventSysId": 24787013, "NewEventStartdate": "2025-12-26", "NewEventEnddate": "2025-12-26" },
      { "EventSysId": 24787012, "NewEventStartdate": "2026-01-02", "NewEventEnddate": "2026-01-02" }
    ]
  };

  // Replace DctSysId with the latest value
  const payload = { ...DEFAULT_REMINDERS_PAYLOAD, DctSysId: dct };

  // Log the full payload being sent to DefaultReminders
  console.log('Payload sent to DocketEventDefaultReminders:', JSON.stringify(payload, null, 2));
  logEvent({ type: 'request', endpoint: 'CaseInformation_DocketEventDefaultReminders', url: reqUrl, headers });
  const res = http.post(reqUrl, JSON.stringify(payload), { headers, tags: { endpoint: 'CaseInformation_DocketEventDefaultReminders' }, timeout: 600000 });
  logEvent({ type: 'response', endpoint: 'CaseInformation_DocketEventDefaultReminders', status: res.status, headers: res.headers, bodySnippet: String(res.body||'').slice(0,500) });
  RESPONSE_LOGS.push({ endpoint: 'CaseInformation_DocketEventDefaultReminders', status: res.status, headers: res.headers, body: String(res.body||'') });

  try {
    const pretty = JSON.stringify(JSON.parse(res.body || '{}'), null, 2);
    console.log('API Response Body (DocketEventDefaultReminders):\n' + pretty);
  } catch (_) {
    console.log('API Response Body (DocketEventDefaultReminders): ' + String(res.body || ''));
  }

  try {
    const parsed = JSON.parse(res.body || '{}');
    const summary = {
      status: res.status,
      is_success: parsed?.is_success,
      message: parsed?.message,
      content: parsed?.content,
    };
    console.log('Summary (DocketEventDefaultReminders): ' + JSON.stringify(summary));
  } catch (_) {}

  check(res, {
    'status is 200/201/204 (DefaultReminders)': (r) => [200, 201, 204].includes(r.status),
    'content true when 200 (DefaultReminders)': (r) => r.status === 200 ? (JSON.parse(r.body || '{}').content === true) : true,
  });
}

// (Combined flow removed in revert)

// (handleSummary removed in revert)
