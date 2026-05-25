import { check } from 'k6';

// Reusable response checks with options:
// - statuses: array of allowed HTTP status codes (default [200])
// - validateBody: function to validate body shape/contents (optional)
export function checkResponse(res, label = 'Response', options = {}) {
  const { statuses = [200], validateBody } = options;

  const checks = {
    [`${label} status in ${JSON.stringify(statuses)}`]: (r) => r && statuses.includes(r.status),
  };

  // Default body-present check unless a custom validator is provided
  if (typeof validateBody === 'function') {
    checks[`${label} body valid`] = (r) => {
      try { return validateBody(r.body, r); } catch { return false; }
    };
  } else {
    checks[`${label} body present`] = (r) => r && (typeof r.body === 'string' ? r.body.length > 0 : !!r.body);
  }

  return check(res, checks);
}
