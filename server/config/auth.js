function createAuthConfig(env) {
  const required = [
    'BASE_URL',
    'CLIENT_ID',
    'CLIENT_SECRET',
    'ISSUER_BASE_URL',
    'SECRET',
    'AUTH0_ROLES_CLAIM',
  ];
  const missing = required.filter((name) => !env[name] || !env[name].trim());

  if (missing.length > 0) {
    throw new Error(`Missing required Auth0 configuration: ${missing.join(', ')}.`);
  }
  const placeholders = ['CLIENT_ID', 'CLIENT_SECRET', 'ISSUER_BASE_URL', 'SECRET', 'AUTH0_ROLES_CLAIM'];
  if (placeholders.some((name) => /YOUR_|REPLACE_WITH|your-college-domain\.edu/i.test(env[name]))) {
    throw new Error('Replace all Auth0 placeholder values in server/.env before starting the portal.');
  }
  if (env.SECRET.length < 32) {
    throw new Error('SECRET must be at least 32 characters long.');
  }

  let baseUrl;
  let issuerUrl;
  let roleClaimUrl;
  try {
    baseUrl = new URL(env.BASE_URL);
    issuerUrl = new URL(env.ISSUER_BASE_URL);
    roleClaimUrl = new URL(env.AUTH0_ROLES_CLAIM);
  } catch {
    throw new Error('BASE_URL, ISSUER_BASE_URL, and AUTH0_ROLES_CLAIM must be valid URLs.');
  }

  if (!['http:', 'https:'].includes(baseUrl.protocol) || issuerUrl.protocol !== 'https:' || roleClaimUrl.protocol !== 'https:') {
    throw new Error('Use an HTTP(S) BASE_URL and HTTPS issuer and role-claim URLs.');
  }
  if (roleClaimUrl.hostname === 'auth0.com' || roleClaimUrl.hostname.endsWith('.auth0.com')) {
    throw new Error('AUTH0_ROLES_CLAIM must use a namespace URL on a domain you control, not an Auth0 domain.');
  }
  if (baseUrl.search || baseUrl.hash || roleClaimUrl.search || roleClaimUrl.hash) {
    throw new Error('BASE_URL and AUTH0_ROLES_CLAIM must not include query strings or fragments.');
  }
  if (env.NODE_ENV === 'production' && baseUrl.protocol !== 'https:') {
    throw new Error('BASE_URL must use HTTPS in production.');
  }

  return {
    authRequired: false,
    auth0Logout: true,
    legacySameSiteCookie: false,
    secret: env.SECRET,
    baseURL: env.BASE_URL,
    clientID: env.CLIENT_ID,
    clientSecret: env.CLIENT_SECRET,
    issuerBaseURL: env.ISSUER_BASE_URL,
    authorizationParams: {
      response_type: 'code',
      response_mode: 'query',
    },
    session: {
      rollingDuration: 30 * 60,
      absoluteDuration: 4 * 60 * 60,
      cookie: {
        httpOnly: true,
        sameSite: 'Lax',
        secure: baseUrl.protocol === 'https:',
      },
    },
  };
}

module.exports = createAuthConfig;
