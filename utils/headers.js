// Helpers to build request headers for k6
export function buildMilanaHeaders(credentials) {
  return {
    'Content-Type': 'application/json',
    'ClientId': credentials.clientId,
    'ClientSecret': credentials.clientSecret,
  };
}

export function buildAutodocketHeaders(defaultHeaders) {
  return { ...defaultHeaders };
}
