# Passwordless auth

The template ships **Better Auth** (`better-auth`) with email one-time code sign-in.
No passwords, no external service.
It is the modern industry-standard passwordless library for TypeScript/Next.js (the same maintainers behind the archived Lucia recommend it).

## Stack

- `better-auth` server instance in `src/server/auth.ts`
- Email one-time code plugin (5-minute codes, per-network address rate limiting built in)
- Persistence: SQLite via Drizzle (`src/server/db.ts`). The file
  `data/auth.db` and its tables are created on first boot. No migration
  step. Swap the drizzle adapter for Postgres when you outgrow SQLite.
- HTTP: `src/app/api/auth/[...all]/route.ts`. The browser client is in
  `src/lib/auth-client.ts`.
- User interface: `/login` (Radix components, axe-tested in e2e)

## Env

```bash
AUTH_SECRET=            # required in production (openssl rand -base64 32)
AUTH_URL=http://localhost:3000
AUTH_EMAIL_FROM=
AUTH_DB_PATH=data/auth.db
AUTH_TRUSTED_ORIGINS=   # comma-separated, when deployed origins differ
```

Emails go out over the same mail server vars as the contact form (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`).
With no mail server configured (dev default), the one-time code is logged to the server console so a fresh scaffold still works end-to-end.

## Flows

- Send code: `POST /api/auth/email-otp/send-verification-otp`
  (`authClient.emailOtp.sendVerificationOtp({ email, type: 'sign-in' })`)
- Verify: `POST /api/auth/email-otp/verify-email`
  (`authClient.emailOtp.verifyEmail({ email, otp })`), which sets the session
  cookie and creates the user on first sign-in
- All endpoints are rate-limited per network address (5 requests/min by default)

## Security notes

- `AUTH_SECRET` is mandatory in production. Development falls back to an ephemeral
  secret (sessions reset on restart).
- The SQLite database is gitignored (`data/`). Back it up or swap to Postgres
  before relying on it in production.
- Native `better-sqlite3` is traced by Next standalone and compiled in the
  Docker image (build tools added to the `deps` stage).

## Adding providers later

Better Auth supports social logins (Google, GitHub, …), passkeys (WebAuthn), and magic links as plugins.
Add them to `src/server/auth.ts` without changing the client interface.
