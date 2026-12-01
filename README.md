# Rias College Portal

A staff-only student registration and directory portal. The Express server
serves the web client, Auth0 handles staff sign-in, and MongoDB stores student
records.

## Requirements

- Node.js 20.19 or newer
- An Auth0 tenant and a Regular Web Application
- A reachable MongoDB instance, local or hosted

## Configure Auth0

1. Create a **Regular Web Application** in Auth0.
2. Set its allowed callback URL to `http://localhost:5000/callback` and its
   allowed logout URL to `http://localhost:5000`. For production, add the
   corresponding HTTPS URLs.
3. Create a `registrar` role and assign it only to approved staff. Disable
   public sign-ups unless staff onboarding is controlled separately. Enable
   MFA for staff accounts in Auth0.
4. Create and activate a **Post Login** Action that adds the Auth0 roles to a
   namespaced ID-token claim. Use a URL on a domain controlled by the college:

   ```js
   const namespace = 'https://your-college-domain.edu';

   exports.onExecutePostLogin = async (event, api) => {
     const roles = event.authorization?.roles || [];
     if (!roles.includes('registrar')) {
       api.access.deny('Registrar access required.');
       return;
     }
     api.idToken.setCustomClaim(`${namespace}/roles`, roles);
   };
   ```

   The namespace plus `/roles` must exactly match `AUTH0_ROLES_CLAIM` below.
   The server checks this claim on every student API request and on the portal
   page; an Auth0 login alone does not grant access.

## Run locally on Windows

1. Open PowerShell in the `server` folder and copy the environment template:

   ```powershell
   Copy-Item .env.example .env
   ```

2. In `.env`, set `ISSUER_BASE_URL`, `CLIENT_ID`, and `CLIENT_SECRET` from the
   Auth0 application, set `AUTH0_ROLES_CLAIM` to the exact Action claim, and
   set `MONGO_URI` to your database connection string.
3. Generate a unique session secret:

   ```powershell
   node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
   ```

   Put the output in `SECRET`. Keep `.env` private; it is ignored by Git.
4. Install the lockfile-pinned packages and start the portal:

   ```powershell
   npm.cmd ci
   npm.cmd start
   ```

5. Open <http://localhost:5000> and sign in through Auth0 with an account
   assigned the `registrar` role.

The server intentionally refuses to start if Auth0 settings are missing or
invalid. A production `BASE_URL` must use HTTPS. The Auth0 callback and logout
URLs must match the deployment URL exactly. Configure `MONGO_URI` with a
least-privilege database account and use the database provider's TLS, network
access controls, encryption, and backup features.
If deployed behind a reverse proxy, configure Express to trust only the known
proxy hops; do not trust arbitrary client-supplied `X-Forwarded-For` headers.

## Security controls

- `/` requires Auth0 authentication and the `registrar` role.
- `/api/*` returns `401` to unauthenticated callers and `403` to callers without
  the registrar role.
- Session cookies are HttpOnly and SameSite=Lax, use Secure cookies with HTTPS,
  and expire after four hours absolute or thirty minutes idle.
- Helmet supplies browser security headers. API requests are rate limited to
  100 per 15 minutes; student registration is additionally limited to 10 per
  15 minutes. JSON request bodies are capped at 10 KB.
- Student directory responses exclude email and phone; successful registration
  responses contain only a generic confirmation.

## API

All endpoints below require an authenticated user with the `registrar` role:

- `GET /api/health` — portal and database availability
- `GET /api/students?page=1&limit=10&search=` — paginated student directory
- `POST /api/students` — register a student

Run the security middleware and Auth0 configuration tests with
`npm.cmd test` from the `server` folder. An Auth0 tenant and MongoDB connection
are required for an end-to-end sign-in and student-record test.
