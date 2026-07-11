# CareerDeck Stage 5B Production Hardening

## Scope

Stage 5B hardens the feedback and production readiness layer after the Stage 5A quota/security tests:

- Feedback ticket numbers now use the `feedback_ticket_counters` table so concurrent submissions cannot produce duplicate daily sequence numbers.
- Feedback screenshot metadata is validated on the client and server before any database write.
- Admin feedback can be filtered by status, type, and search text, with CSV export behind admin authentication.
- Feedback UI copy has been cleaned up for student and admin pages.

## Database

Apply migrations in order:

1. `drizzle/0001_stage_2_core.sql`
2. `drizzle/0002_stage_4_feedback.sql`
3. `drizzle/0003_stage_5b_feedback_hardening.sql`

New/confirmed table:

- `feedback_ticket_counters`
  - `ticket_date` primary key, formatted as `YYYYMMDD`
  - `last_sequence`
  - `updated_at`

The Stage 5B migration backfills the counter table from existing `feedback_tickets` rows.

## Required Environment

Set these values only on the server:

- `DATABASE_URL`
- `CAREERDECK_OWNER_EMAIL`
- `CAREERDECK_OWNER_PASSWORD_HASH`
- `CAREERDECK_SESSION_SECRET`
- `CAREERDECK_INVITE_HASH_SECRET`
- `OPENAI_API_KEY`
- `CAREERDECK_FEEDBACK_LOOKUP_SECRET`

Optional AI controls:

- `CAREERDECK_AI_MODEL`
- `CAREERDECK_AI_MAX_INPUT_CHARS`
- `CAREERDECK_AI_MAX_OUTPUT_TOKENS`
- `CAREERDECK_AI_TIMEOUT_MS`

Never expose `OPENAI_API_KEY` or server secrets in browser code, HTML, localStorage, or API responses.

## Preflight Checklist

Run before preview or deployment:

```powershell
$env:Path='C:\Users\12035\Documents\网站\.tools\node\node-v24.18.0-win-x64;' + $env:Path
npm run verify
```

Manual checks:

- `/feedback` loads and allows only PNG/JPG/WebP screenshot metadata up to 4MB.
- `/feedback/[ticketNumber]` requires the private lookup token and never shows internal notes.
- `/admin/feedback` requires an admin session.
- `/admin/feedback?status=resolved&q=...` filters results.
- `/api/admin/feedback?format=csv` returns CSV only for authenticated admins.
- AI routes still require invite quota and never leak `OPENAI_API_KEY`.

## Remaining Deployment Risk

- Screenshot file storage is not connected yet; Stage 5B validates screenshot metadata and keeps the database schema ready for attachments.
- Production email notification for feedback replies is still optional and not wired.
- Real production concurrency should be rechecked against the deployed PostgreSQL instance after migrations are applied.
