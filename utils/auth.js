// K6-Performance/utils/auth.js
// Minimal auth helper for k6 scripts using Playwright global-setup output (auth.json)
import { readFileSync } from 'fs';

// Loads tokens from auth.json (created by Playwright global-setup)
export function loadAuthTokens() {
  try {
    const data = readFileSync('./auth.json', 'utf-8');
    const json = JSON.parse(data);
    return json;
  } catch (e) {
    throw new Error('Failed to load auth.json: ' + e.message);
  }
}

// Builds default headers for API requests
export function buildDefaultHeaders(tokens) {
  if (!tokens || !tokens.accessToken) throw new Error('Missing accessToken in tokens');
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${tokens.accessToken}`,
    'x-auth': `Bearer ${tokens.accessToken}`,
  };
}

// Asserts that tokens are present and valid
export function assertTokens(tokens) {
  if (!tokens || !tokens.accessToken) throw new Error('No valid tokens found in auth.json');
}
