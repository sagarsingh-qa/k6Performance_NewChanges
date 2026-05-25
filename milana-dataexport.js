import http from 'k6/http';
import { check } from 'k6';
import { loadAuthTokens, buildDefaultHeaders, assertTokens } from './auth.js';
import { url, endpoints, credentials } from './utils/config.js';
import { buildMilanaHeaders } from './utils/headers.js';
// k6 does not support Node's fs/require; we'll use console logs and handleSummary to persist details.
// Note: We rely on default auth headers from global setup (Authorization, x-auth)
import { checkResponse } from './utils/checks.js';
export { options } from './utils/runConfig.js';
import { logEvent, buildSummaryOutputs } from './utils/k6Logger.js';

// Load tokens for compatibility with other API modules (not used in Milana headers)
const __tokens = loadAuthTokens();
assertTokens(__tokens);
const __defaultHeaders = buildDefaultHeaders(__tokens);

// For Milana Data Export, only stage ClientId and ClientSecret are required

export default function () {
    // Build headers with only ClientId, ClientSecret, and Content-Type
    const milanaHeaders = buildMilanaHeaders(credentials);

    // Make Milana Data Export API request - GetCases (GET with query parameters, no payload)
    // Log request information
    // moved request details to unified log file
    logEvent({ type: 'request', endpoint: 'MilanaDataExport_GetCases', url: `${url.MilanaDataExport_baseURL}${endpoints.MilanaDataExport_GetCases}`, headers: milanaHeaders });

    const res = http.get(
        `${url.MilanaDataExport_baseURL}${endpoints.MilanaDataExport_GetCases}`,
        { headers: milanaHeaders, tags: { endpoint: 'MilanaDataExport_GetCases' } }
    );
    // Log response details
    // moved response details to unified log file
    logEvent({ type: 'response', endpoint: 'MilanaDataExport_GetCases', status: res.status, headers: res.headers, bodySnippet: String(res.body||'').slice(0,500) });

    // Capture for summary output
    __LAST_MILANA_REQ = {
        url: `${url.MilanaDataExport_baseURL}${endpoints.MilanaDataExport_GetCases}`,
        headers: milanaHeaders,
    };
    __LAST_MILANA_RES = {
        status: res.status,
        headers: res.headers,
        bodySnippet: String(res.body||'').slice(0,500),
    };

    // Check response using reusable checks
    checkResponse(res, 'Milana GetCases', { statuses: [200] });
}

// Globals to capture last request/response for summary writing
let __LAST_MILANA_REQ = null;
let __LAST_MILANA_RES = null;

// Persist a JSON with request/response details using k6's handleSummary
export function handleSummary(data) {
    const summary = {
        test: 'MilanaDataExport_GetCases',
        request: __LAST_MILANA_REQ,
        response: __LAST_MILANA_RES,
        metrics: {
            http_req_failed: data.metrics.http_req_failed,
            http_req_duration: data.metrics.http_req_duration,
        },
    };
    const outputs = buildSummaryOutputs();
    outputs['results/milana_getcases_last.json'] = JSON.stringify(summary, null, 2);
    return outputs;
}
