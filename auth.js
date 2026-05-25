// K6 auth helper: load tokens from auth.json and build headers
// Note: k6 provides a global open() in init context; no import needed.

export function loadAuthTokens() {
  try {
    const raw = open('../auth.json');
    const parsed = JSON.parse(raw);
    const { authorization, ['x-auth']: xauth } = parsed || {};
    if (!authorization || !xauth) {
      throw new Error('auth.json missing x-auth or authorization');
    }
    return { authorization, xauth };
  } catch (err) {
    // In k6, console.error is available
    console.error(`Failed to read tokens from ../auth.json: ${err.message}`);
    return { authorization: null, xauth: null };
  }
}

export function buildDefaultHeaders({ authorization, xauth }) {
  const headers = {
    'Content-Type': 'application/json',
  };
  // Always include Bearer token for standard auth
  headers['Authorization'] = `Bearer ${authorization}`;
  // Include custom app tokens as required by APIs
  headers['x-auth'] = `Bearer ${xauth}`;
  return headers;
}

export function assertTokens(tokens) {
  if (!tokens.authorization || !tokens.xauth) {
    throw new Error('Auth tokens not available; run global-setup to generate auth.json.');
  }
}

