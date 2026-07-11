# CareerDeck Stage 2 Setup

Stage 2 adds database schema, server-owned student identity, administrator sessions, invite code management foundations, and protected admin pages.

## Server Environment

Copy `.env.example` to `.env.local` and fill only server-side values:

- `DATABASE_URL`: PostgreSQL connection string.
- `CAREERDECK_OWNER_EMAIL`: owner admin email.
- `CAREERDECK_OWNER_PASSWORD_HASH`: password hash produced by `createPasswordHash`.
- `CAREERDECK_SESSION_SECRET`: long random session signing secret.
- `CAREERDECK_INVITE_HASH_SECRET`: long random HMAC secret for invite code hashes.
- `OPENAI_API_KEY`: reserved for stage 3 server-side AI proxy.

Never place `OPENAI_API_KEY`, database credentials, session secrets, or invite hash secrets in client code, HTML, localStorage, or public files.

## Database Migration

Apply `drizzle/0001_stage_2_core.sql` to the configured PostgreSQL database. It creates:

- `students`
- `admin_users`
- `invite_codes`
- `invite_code_events`
- `ai_usage_records`

Important constraints:

- `invite_codes.code_hash` is unique.
- `ai_usage_records.request_id` is unique.
- `invite_codes.used_uses <= invite_codes.total_uses`.
- Invite audit events are append-only; invite usage records should not be deleted.

## Current Behavior

Without `DATABASE_URL`, the app remains safe:

- `/api/identity` still issues an HttpOnly anonymous student ID cookie.
- `/admin/login` shows that owner credentials are not configured.
- `/admin/*` protected pages redirect anonymous users to `/admin/login`.
- `/api/admin/invite-codes` rejects anonymous users.
- owner-only invite generation can return preview codes, but it reports `persisted: false`.

With `DATABASE_URL`, invite generation writes hashed invite records and audit events. Raw invite codes are returned only in the generation response so an admin can copy them once.

## Verification

Run:

```bash
npm run verify
```

The preview verifier checks:

- 5 public HTML routes.
- 5 protected admin redirects.
- `/api/identity` HttpOnly student cookie issuance.
- `/api/admin/invite-codes` anonymous rejection.
- `/api/admin/login` unavailable state before owner credentials are configured.
