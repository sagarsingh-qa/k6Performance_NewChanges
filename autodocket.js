import http from 'k6/http';
import { check } from 'k6';
import { loadAuthTokens, buildDefaultHeaders, assertTokens } from './auth.js';
import { url, endpoints } from './utils/config.js';
import { buildAutodocketHeaders } from './utils/headers.js';
import { checkResponse } from './utils/checks.js';
import { options as baseOptions, createAutodocketScenariosFixedIterations } from './utils/runConfig.js';
import { logEvent, buildSummaryOutputs } from './utils/k6Logger.js';

// Define per-endpoint scenarios with 100 VUs each, reusing thresholds from runConfig
export const options = {
  thresholds: baseOptions.thresholds,
  // Equalize request counts per API: 2 VUs each, same iterations per VU (configurable via env)
  scenarios: createAutodocketScenariosFixedIterations(),
};

// Init stage: load tokens and prepare headers once
const __tokens = loadAuthTokens();
assertTokens(__tokens);
const __defaultHeaders = buildDefaultHeaders(__tokens);

export function execAccounts() {
  const autodocketHeaders = buildAutodocketHeaders(__defaultHeaders);
  const reqUrl = `${url.AutoDocket_baseURL}${endpoints.AutoDocket_Accounts}`;
  logEvent({ type: 'request', endpoint: 'AutoDocket_Accounts', url: reqUrl, headers: autodocketHeaders });
  const res = http.get(reqUrl, { headers: autodocketHeaders, tags: { endpoint: 'AutoDocket_Accounts' } });
  // moved response details to unified log file
  logEvent({ type: 'response', endpoint: 'AutoDocket_Accounts', status: res.status, headers: res.headers, bodySnippet: String(res.body||'').slice(0,500) });
  checkResponse(res, 'AutoDocket Accounts', { statuses: [200] });
}

export function execAccountSetting() {
  const autodocketHeaders = buildAutodocketHeaders(__defaultHeaders);
  const reqUrl = `${url.AutoDocket_baseURL}${endpoints.AutoDocket_AccountSetting}`;
  logEvent({ type: 'request', endpoint: 'AutoDocket_AccountSetting', url: reqUrl, headers: autodocketHeaders });
  const resSetting = http.get(reqUrl, { headers: autodocketHeaders, tags: { endpoint: 'AutoDocket_AccountSetting' } });
  // moved response details to unified log file
  logEvent({ type: 'response', endpoint: 'AutoDocket_AccountSetting', status: resSetting.status, headers: resSetting.headers, bodySnippet: String(resSetting.body||'').slice(0,500) });
  checkResponse(resSetting, 'AutoDocket AccountSetting', { statuses: [200] });
}

export function execAccountsIdentity() {
  const autodocketHeaders = buildAutodocketHeaders(__defaultHeaders);
  const reqUrl = `${url.AutoDocket_baseURL}${endpoints.AutoDocket_AccountsIdentity}`;
  logEvent({ type: 'request', endpoint: 'AutoDocket_AccountsIdentity', url: reqUrl, headers: autodocketHeaders });
  const resIdentity = http.get(reqUrl, { headers: autodocketHeaders, tags: { endpoint: 'AutoDocket_AccountsIdentity' } });
  // moved response details to unified log file
  logEvent({ type: 'response', endpoint: 'AutoDocket_AccountsIdentity', status: resIdentity.status, headers: resIdentity.headers, bodySnippet: String(resIdentity.body||'').slice(0,500) });
  checkResponse(resIdentity, 'AutoDocket AccountsIdentity', { statuses: [200] });
}

export function execAttorneyEmailDomains() {
  const autodocketHeaders = buildAutodocketHeaders(__defaultHeaders);
  const reqUrl = `${url.AutoDocket_baseURL}${endpoints.AutoDocket_AttorneyEmailDomains}`;
  logEvent({ type: 'request', endpoint: 'AutoDocket_AttorneyEmailDomains', url: reqUrl, headers: autodocketHeaders });
  const resAttorneyDomains = http.get(reqUrl, { headers: autodocketHeaders, tags: { endpoint: 'AutoDocket_AttorneyEmailDomains' } });
  // moved response details to unified log file
  logEvent({ type: 'response', endpoint: 'AutoDocket_AttorneyEmailDomains', status: resAttorneyDomains.status, headers: resAttorneyDomains.headers, bodySnippet: String(resAttorneyDomains.body||'').slice(0,500) });
  checkResponse(resAttorneyDomains, 'AutoDocket AttorneyEmailDomains', { statuses: [200] });
}

export function execEmailDetails() {
  const autodocketHeaders = buildAutodocketHeaders(__defaultHeaders);
  const reqUrl = `${url.AutoDocket_baseURL}${endpoints.AutoDocket_EmailDetails}`;
  logEvent({ type: 'request', endpoint: 'AutoDocket_EmailDetails', url: reqUrl, headers: autodocketHeaders });
  const resEmailDetails = http.get(reqUrl, { headers: autodocketHeaders, tags: { endpoint: 'AutoDocket_EmailDetails' } });
  // moved response details to unified log file
  logEvent({ type: 'response', endpoint: 'AutoDocket_EmailDetails', status: resEmailDetails.status, headers: resEmailDetails.headers, bodySnippet: String(resEmailDetails.body||'').slice(0,500) });
  checkResponse(resEmailDetails, 'AutoDocket EmailDetails', { statuses: [200] });
}

// New endpoint: Email Body content by ID
export function execEmailBody() {
  const autodocketHeaders = buildAutodocketHeaders(__defaultHeaders);
  const reqUrl = `${url.AutoDocket_baseURL}${endpoints.AutoDocket_EmailBody}`;
  logEvent({ type: 'request', endpoint: 'AutoDocket_EmailBody', url: reqUrl, headers: autodocketHeaders });
  const resEmailBody = http.get(reqUrl, { headers: autodocketHeaders, tags: { endpoint: 'AutoDocket_EmailBody' } });
  // moved response details to unified log file
  logEvent({ type: 'response', endpoint: 'AutoDocket_EmailBody', status: resEmailBody.status, headers: resEmailBody.headers, bodySnippet: String(resEmailBody.body||'').slice(0,500) });
  checkResponse(resEmailBody, 'AutoDocket EmailBody', { statuses: [200] });
}

// New endpoint: Email Attachments by ID
export function execEmailAttachments() {
  const autodocketHeaders = buildAutodocketHeaders(__defaultHeaders);
  const reqUrl = `${url.AutoDocket_baseURL}${endpoints.AutoDocket_EmailAttachments}`;
  logEvent({ type: 'request', endpoint: 'AutoDocket_EmailAttachments', url: reqUrl, headers: autodocketHeaders });
  const resEmailAttachments = http.get(reqUrl, { headers: autodocketHeaders, tags: { endpoint: 'AutoDocket_EmailAttachments' } });
  logEvent({ type: 'response', endpoint: 'AutoDocket_EmailAttachments', status: resEmailAttachments.status, headers: resEmailAttachments.headers, bodySnippet: String(resEmailAttachments.body||'').slice(0,500) });
  checkResponse(resEmailAttachments, 'AutoDocket EmailAttachments', { statuses: [200] });
}

// New endpoint: Email Activities by ID
export function execEmailActivities() {
  const autodocketHeaders = buildAutodocketHeaders(__defaultHeaders);
  const reqUrl = `${url.AutoDocket_baseURL}${endpoints.AutoDocket_EmailActivities}`;
  logEvent({ type: 'request', endpoint: 'AutoDocket_EmailActivities', url: reqUrl, headers: autodocketHeaders });
  const resEmailActivities = http.get(reqUrl, { headers: autodocketHeaders, tags: { endpoint: 'AutoDocket_EmailActivities' } });
  logEvent({ type: 'response', endpoint: 'AutoDocket_EmailActivities', status: resEmailActivities.status, headers: resEmailActivities.headers, bodySnippet: String(resEmailActivities.body||'').slice(0,500) });
  checkResponse(resEmailActivities, 'AutoDocket EmailActivities', { statuses: [200] });
}

// New endpoint: AutoDocket Case Mapping by ID
export function execAutoDocketCaseMapping() {
  const autodocketHeaders = buildAutodocketHeaders(__defaultHeaders);
  const reqUrl = `${url.AutoDocket_baseURL}${endpoints.AutoDocket_AutoDocketCaseMapping}`;
  logEvent({ type: 'request', endpoint: 'AutoDocket_AutoDocketCaseMapping', url: reqUrl, headers: autodocketHeaders });
  const resCaseMapping = http.get(reqUrl, { headers: autodocketHeaders, tags: { endpoint: 'AutoDocket_AutoDocketCaseMapping' } });
  logEvent({ type: 'response', endpoint: 'AutoDocket_AutoDocketCaseMapping', status: resCaseMapping.status, headers: resCaseMapping.headers, bodySnippet: String(resCaseMapping.body||'').slice(0,500) });
  checkResponse(resCaseMapping, 'AutoDocket CaseMapping', { statuses: [200] });
}



export function handleSummary() {
  // Aggregate all logged events into the single project logfile
  return buildSummaryOutputs();
}
