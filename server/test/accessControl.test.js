const assert = require('node:assert/strict');
const test = require('node:test');
const { auth } = require('express-openid-connect');
const createAuthConfig = require('../config/auth');
const {
  createRequireRegistrarApi,
  createRequireRegistrarPage,
  hasRegistrarRole,
  requireAuthenticatedApi,
} = require('../middleware/accessControl');

const rolesClaim = 'https://college.example/roles';

function responseDouble() {
  return {
    statusCode: 200,
    body: undefined,
    contentType: undefined,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
    type(contentType) {
      this.contentType = contentType;
      return this;
    },
    send(body) {
      this.body = body;
      return this;
    },
  };
}

function validAuthEnv(overrides = {}) {
  return {
    BASE_URL: 'http://localhost:5000',
    CLIENT_ID: 'auth0-client-id',
    CLIENT_SECRET: 'auth0-client-secret',
    ISSUER_BASE_URL: 'https://tenant.example.auth0.com',
    SECRET: '0123456789abcdef0123456789abcdef',
    AUTH0_ROLES_CLAIM: rolesClaim,
    NODE_ENV: 'development',
    ...overrides,
  };
}

test('unauthenticated API requests are rejected', () => {
  const res = responseDouble();
  let continued = false;

  requireAuthenticatedApi({}, res, () => { continued = true; });

  assert.equal(res.statusCode, 401);
  assert.equal(continued, false);
});

test('registrar role is required for API access', () => {
  const res = responseDouble();
  let continued = false;

  createRequireRegistrarApi(rolesClaim)(
    { oidc: { user: { [rolesClaim]: ['student'] } } },
    res,
    () => { continued = true; }
  );

  assert.equal(res.statusCode, 403);
  assert.equal(continued, false);
});

test('registrar role permits API access', () => {
  const res = responseDouble();
  let continued = false;

  createRequireRegistrarApi(rolesClaim)(
    { oidc: { user: { [rolesClaim]: ['registrar'] } } },
    res,
    () => { continued = true; }
  );

  assert.equal(continued, true);
});

test('a missing or malformed roles claim fails closed', () => {
  assert.equal(hasRegistrarRole({}, rolesClaim), false);
  assert.equal(hasRegistrarRole({ [rolesClaim]: 'registrar' }, rolesClaim), false);
  assert.equal(hasRegistrarRole({ [rolesClaim]: ['registrar'] }, rolesClaim), true);
});

test('portal page denies authenticated users without the registrar role', () => {
  const res = responseDouble();
  let continued = false;

  createRequireRegistrarPage(rolesClaim)(
    { oidc: { user: { [rolesClaim]: [] } } },
    res,
    () => { continued = true; }
  );

  assert.equal(res.statusCode, 403);
  assert.equal(res.contentType, 'text');
  assert.equal(continued, false);
});

test('Auth0 configuration requires all settings and a long session secret', () => {
  assert.throws(() => createAuthConfig({}), /Missing required Auth0 configuration/);
  assert.throws(
    () => createAuthConfig(validAuthEnv({ CLIENT_SECRET: 'YOUR_AUTH0_CLIENT_SECRET' })),
    /Replace all Auth0 placeholder values/
  );
  assert.throws(
    () => createAuthConfig(validAuthEnv({ SECRET: 'too-short' })),
    /at least 32 characters/
  );
});

test('Auth0 SDK accepts the validated application configuration', () => {
  assert.equal(typeof auth(createAuthConfig(validAuthEnv())), 'function');
});

test('production Auth0 sessions require HTTPS and secure cookies', () => {
  assert.throws(
    () => createAuthConfig(validAuthEnv({ NODE_ENV: 'production' })),
    /BASE_URL must use HTTPS in production/
  );

  const config = createAuthConfig(validAuthEnv({
    BASE_URL: 'https://portal.example.edu',
    NODE_ENV: 'production',
  }));
  assert.equal(config.session.cookie.secure, true);
  assert.equal(config.session.cookie.httpOnly, true);
  assert.equal(config.session.cookie.sameSite, 'Lax');
  assert.equal(config.authorizationParams.response_type, 'code');
  assert.equal(config.authorizationParams.response_mode, 'query');
  assert.equal(config.legacySameSiteCookie, false);
});

test('Auth0 role claim must use a college-controlled HTTPS namespace', () => {
  assert.throws(
    () => createAuthConfig(validAuthEnv({ AUTH0_ROLES_CLAIM: 'https://tenant.auth0.com/roles' })),
    /not an Auth0 domain/
  );
  assert.throws(
    () => createAuthConfig(validAuthEnv({ AUTH0_ROLES_CLAIM: 'http://college.example/roles' })),
    /HTTPS issuer and role-claim URLs/
  );
});
