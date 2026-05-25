import http from 'k6/http';
import { check } from 'k6';
import { loadAuthTokens, buildDefaultHeaders, assertTokens } from '../../../auth.js';
import { url, endpoints } from '../../../utils/config.js';
import { logEvent } from '../../../utils/k6Logger.js';

function generateUuidV4() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function buildCaseManagementHeaders(defaultHeaders) {
  const { Authorization, 'x-auth': xauth, ...rest } = defaultHeaders;
  return {
    ...rest,
    Authorization,
    'x-auth': xauth,
    'Content-Type': 'application/json',
  };
}

function formatDate(date) {
  // Format: Tue Mar 10 2026
  return date.toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: '2-digit', year: 'numeric'
  }).replace(',', '');
}

function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function addMonths(date, months) {
  const d = new Date(date);
  d.setMonth(d.getMonth() + months);
  return d;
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
    create_simple_docket_flow: {
      executor: 'per-vu-iterations',
      exec: 'execCreateSimpleDocketFlow',
      vus: VUS,
      iterations: ITERATIONS,
      tags: { endpoint: 'CreateSimpleDocketFlow' },
    },
  },
};

const __tokens = loadAuthTokens();
assertTokens(__tokens);
const __defaultHeaders = buildDefaultHeaders(__tokens);

export function execCreateSimpleDocketFlow() {
  // Step 1: SaveDocketInformation
  const headers = buildCaseManagementHeaders(__defaultHeaders);
  const saveDocketUrl = `${url.CaseManagement_baseURL}${endpoints.Docket_SaveDocketInformation || 'Docket/SaveDocketInformation'}`;
  const today = new Date('2026-03-10T00:00:00'); // Current date
  const triggerDateStr = formatDate(today);
  const docketGroupID = generateUuidV4();

  const saveDocketPayload = {
    CaseSysId: 23712710,
    crJurisdictionID: '$CA:LACEQA',
    keyCode: '$FA',
    DocketTitle: 'Date of first appearance by defendant (other than by filing answer).',
    inDocumentNumber: null,
    TriggerDate: triggerDateStr,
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
    keyCodeDescription: 'Date of first appearance by defendant (other than by filing answer).',
    docketGroupID,
    purgeId: true,
    isTriggerEventOnly: false,
    isTriggerDateModified: false,
    isDocketFact: false,
    MilanaDefaultDocketCustomField1: '1',
    MilanaDefaultDocketCustomField2: '2',
    MilanaDefaultDocketCustomField3: null,
    MilanaDefaultDocketCustomField4: '4',
    MilanaDefaultDocketCustomField5: '181',
    MilanaDefaultDocketCustomField6: null,
    MilanaDefaultDocketCustomField7: '191',
    MilanaDefaultDocketCustomField8: '194',
    MilanaDefaultDocketCustomField9: '134,135',
    MilanaDefaultDocketCustomField10: '184,185',
    MilanaDefaultDocketCustomField11: '171,172',
    MilanaDefaultDocketCustomField12: '198,199'
  };

  logEvent({ type: 'request', endpoint: 'CaseInformation', url: saveDocketUrl, headers });
  const saveDocketRes = http.post(saveDocketUrl, JSON.stringify(saveDocketPayload), { headers, tags: { endpoint: 'CaseInformation' } });
  logEvent({ type: 'response', endpoint: 'CaseInformation', status: saveDocketRes.status, headers: saveDocketRes.headers, bodySnippet: String(saveDocketRes.body||'').slice(0,500) });

  check(saveDocketRes, {
    'status is 200/201/204 (SaveDocketInformation)': (r) => [200, 201, 204].includes(r.status),
    'is_success true when 200': (r) => r.status === 200 ? (JSON.parse(r.body || '{}').is_success === true) : true,
  });

  let docketSysId = null;
  let barcode = null;
  let triggerDateISO = null;
  try {
    const parsed = JSON.parse(saveDocketRes.body || '{}');
    if (parsed?.is_success && parsed?.content?.docketSysId) {
      docketSysId = parsed.content.docketSysId;
      barcode = parsed.content.inBarcode;
      triggerDateISO = parsed.content.triggerDate;
    }
  } catch (_) {}

  if (!docketSysId) {
    console.log('Failed to create docket, aborting.');
    return;
  }

  // Step 2: SaveEvents
  const saveEventsUrl = `${url.CaseManagement_baseURL}${endpoints.CaseInformation_Docket_SaveEvent || 'Docket/SaveEvents'}`;
  // Calculate event dates
  const event1Date = addDays(today, 61); // 61 days forward
  const event2Date = addDays(today, 15); // 15 days forward
  const event3Date = today; // trigger date

  const saveEventsPayload = {
    Events: [
      {
        EventSysId: 0,
        EventId: 2,
        Priority: 1,
        LocationSysId: 352,
        ShortName: 'First court day a motion for summary judgment/adjudication may be brought against defendant.',
        Caption: 'First court day a motion for summary judgment/adjudication may be brought against defendant.',
        Rule: 'CCP 437c(a)(1)',
        CourtId: '$CA:LACEQA',
        IsOnFirmCalendar: false,
        NodeLevel: 1,
        IsCustomCourtRuleSet: false,
        parentFormulaId: 'CA:DISC-02471',
        uniqueFormulaId: 'CA:DISC-02472',
        isPrimaryKeyEvent: false,
        isManualDateOverride: false,
        isManualTimeOverride: false,
        calculationSummary: 'Count forward 61 calendar days, if this date lands on a non-court day move the date forward to the next court day.',
        EventTypeId: '$SJ',
        StatusSysId: 1,
        JudgeSysId: null,
        IncludeReminders: true,
        IsUserRuleSet: false,
        InAction: 'I',
        DocketSysId: docketSysId,
        IsAllDay: true,
        NodeParent: 0,
        StartDateObj: event1Date.toISOString().split('T')[0] + 'T00:00:00',
        EndDateObj: event1Date.toISOString().split('T')[0] + 'T00:00:00',
        keyCode: null
      },
      {
        EventSysId: 0,
        EventId: 3,
        Priority: 1,
        LocationSysId: 352,
        ShortName: 'Direct calendar court: If first appearance of defendant is made after a notice of all purpose assignment, last court day for defendant to exercise CCP 170.6 challenge to judge.',
        Caption: 'Direct calendar court: If first appearance of defendant is made after a notice of all purpose assignment, last court day for defendant to exercise CCP 170.6 challenge to judge.',
        Rule: 'CCP 170.6(a)(2)',
        CourtId: '$CA:LACEQA',
        IsOnFirmCalendar: false,
        NodeLevel: 1,
        IsCustomCourtRuleSet: false,
        parentFormulaId: 'CA:DISC-02471',
        uniqueFormulaId: 'CA:DISC-02473',
        isPrimaryKeyEvent: false,
        isManualDateOverride: false,
        isManualTimeOverride: false,
        calculationSummary: 'Count forward 15 calendar days, if this date lands on a non-court day move the date forward to the next court day.',
        EventTypeId: '$PT',
        StatusSysId: 1,
        JudgeSysId: null,
        IncludeReminders: true,
        IsUserRuleSet: false,
        InAction: 'I',
        DocketSysId: docketSysId,
        IsAllDay: true,
        NodeParent: 0,
        StartDateObj: event2Date.toISOString().split('T')[0] + 'T00:00:00',
        EndDateObj: event2Date.toISOString().split('T')[0] + 'T00:00:00',
        keyCode: null
      },
      {
        EventSysId: 0,
        EventId: 1,
        Priority: 1,
        LocationSysId: 352,
        ShortName: 'Date of first appearance by defendant (other than by filing answer).',
        Caption: 'Date of first appearance by defendant (other than by filing answer).',
        Rule: 'CCP 1014',
        CourtId: '$CA:LACEQA',
        IsOnFirmCalendar: false,
        NodeLevel: 0,
        IsCustomCourtRuleSet: false,
        parentFormulaId: '',
        uniqueFormulaId: 'CA:DISC-02471',
        isPrimaryKeyEvent: true,
        isManualDateOverride: false,
        isManualTimeOverride: false,
        calculationSummary: 'Does not have its own calculation and falls on the date you provide.',
        EventTypeId: '$FA',
        StatusSysId: 1,
        JudgeSysId: null,
        IncludeReminders: true,
        IsUserRuleSet: false,
        InAction: 'I',
        DocketSysId: docketSysId,
        IsAllDay: true,
        NodeParent: 0,
        StartDateObj: today.toISOString().split('T')[0] + 'T00:00:00',
        EndDateObj: today.toISOString().split('T')[0] + 'T00:00:00',
        keyCode: '$FA'
      }
    ],
    CompanyId: 1,
    DocketSysID: docketSysId,
    Entity: 'docket',
    InUserSysID: -2,
    activateDocket: true,
    OmittedEvents: []
  };

  logEvent({ type: 'request', endpoint: 'CaseInformation_Docket_SaveEvent', url: saveEventsUrl, headers });
  const saveEventsRes = http.post(saveEventsUrl, JSON.stringify(saveEventsPayload), { headers, tags: { endpoint: 'CaseInformation_Docket_SaveEvent' } });
  logEvent({ type: 'response', endpoint: 'CaseInformation_Docket_SaveEvent', status: saveEventsRes.status, headers: saveEventsRes.headers, bodySnippet: String(saveEventsRes.body||'').slice(0,500) });

  check(saveEventsRes, {
    'status is 200/201/204 (SaveEvents)': (r) => [200, 201, 204].includes(r.status),
    'is_success true when 200 (SaveEvents)': (r) => r.status === 200 ? (JSON.parse(r.body || '{}').is_success === true) : true,
  });

  // Step 2.5: GET DocketEventsList to get eventSysId values
  const docketEventsListUrl = `https://api.qa.stridyn.aderant.com/milana-casemanagement-readapi/api/Event/DocketEventsList?dctSysId=${docketSysId}`;
  const docketEventsListRes = http.get(docketEventsListUrl, { headers });
  let eventSysIds = [];
  try {
    const parsed = JSON.parse(docketEventsListRes.body || '{}');
    if (Array.isArray(parsed?.content)) {
      eventSysIds = parsed.content.slice(0, 3).map(ev => ev.eventSysId); // Get first 3 eventSysIds
    }
    console.log('DocketEventsList eventSysIds:', eventSysIds);
  } catch (_) {
    console.log('Failed to parse DocketEventsList response');
  }

  if (eventSysIds.length < 3) {
    console.log('Failed to get eventSysIds, aborting.');
    return;
  }

  // Step 3: DocketEventDefaultReminders
  const defaultRemindersUrl = `${url.CaseManagement_baseURL}${endpoints.CaseInformation_DocketEventDefaultReminders || 'Event/DocketEventDefaultReminders'}`;
  const recurringEvents = [
    {
      EventSysId: eventSysIds[0],
      NewEventStartdate: event1Date.toISOString().split('T')[0],
      NewEventEnddate: event1Date.toISOString().split('T')[0]
    },
    {
      EventSysId: eventSysIds[1],
      NewEventStartdate: event2Date.toISOString().split('T')[0],
      NewEventEnddate: event2Date.toISOString().split('T')[0]
    },
    {
      EventSysId: eventSysIds[2],
      NewEventStartdate: today.toISOString().split('T')[0],
      NewEventEnddate: today.toISOString().split('T')[0]
    }
  ];

  const defaultRemindersPayload = {
    DctSysId: docketSysId,
    RecurringEvents: recurringEvents
  };

  // Print the payload sent to DefaultReminders
  console.log('Payload sent to DocketEventDefaultReminders:', JSON.stringify(defaultRemindersPayload, null, 2));
  logEvent({ type: 'request', endpoint: 'CaseInformation_DocketEventDefaultReminders', url: defaultRemindersUrl, headers });
  const defaultRemindersRes = http.post(defaultRemindersUrl, JSON.stringify(defaultRemindersPayload), { headers, tags: { endpoint: 'CaseInformation_DocketEventDefaultReminders' }, timeout: 600000 });
  logEvent({ type: 'response', endpoint: 'CaseInformation_DocketEventDefaultReminders', status: defaultRemindersRes.status, headers: defaultRemindersRes.headers, bodySnippet: String(defaultRemindersRes.body||'').slice(0,500) });

  // Print the full API response for DefaultReminders
  try {
    const pretty = JSON.stringify(JSON.parse(defaultRemindersRes.body || '{}'), null, 2);
    console.log('API Response Body (DefaultReminders):\n' + pretty);
  } catch (_) {
    console.log('API Response Body (DefaultReminders): ' + String(defaultRemindersRes.body || ''));
  }

  check(defaultRemindersRes, {
    'status is 200/201/204 (DefaultReminders)': (r) => [200, 201, 204].includes(r.status),
    'content true when 200 (DefaultReminders)': (r) => r.status === 200 ? (JSON.parse(r.body || '{}').content === true) : true,
  });
}
