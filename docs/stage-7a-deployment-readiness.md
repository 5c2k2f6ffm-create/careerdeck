# CareerDeck Stage 7A Deployment Readiness

## Scope

Stage 7A prepares the current CareerDeck application for a later public deployment. It does not deploy the site, create cloud resources, add paid features, or store student resume content on the server.

This stage covers:

- environment variable checklist
- database migration order and database purpose
- administrator bootstrap steps
- invite-code, AI quota, and feedback test plan
- local and production-preview verification commands
- security checklist before Stage 7B deployment
- remaining risks for the public launch

## Current Product Boundary

CareerDeck remains a free public-benefit resume project:

- all templates, editing, local save, JSON export/import, and feedback remain free
- no memberships, plans, payments, paid export gates, or watermarks are present
- AI access is controlled by invite codes and server-side quota
- OpenAI keys must stay server-side only
- JD matching is currently a reserved integration point under `features/resume-studio/jd-match`

## Database Purpose

The database is required for server-owned state that cannot safely live in browser storage:

- anonymous student identity cookies
- admin users and admin sessions
- invite code hashes, statuses, quotas, and audit events
- AI usage records and request IDs
- feedback tickets, replies, attachment metadata, lookup tokens, and ticket counters

The database does **not** currently store all generated resume content. The Resume Studio draft is local to the student browser through `localStorage` and JSON export/import. If a future stage adds cloud resume saving, it should be explicit, opt-in, and documented separately.

## Database Migrations

Apply migrations in this order:

1. `drizzle/0001_stage_2_core.sql`
2. `drizzle/0002_stage_4_feedback.sql`
3. `drizzle/0003_stage_5b_feedback_hardening.sql`

Tables present after migration:

- `students`
- `admin_users`
- `invite_codes`
- `invite_code_events`
- `ai_usage_records`
- `feedback_tickets`
- `feedback_replies`
- `feedback_attachments`
- `feedback_ticket_counters`

Important constraints:

- invite code hashes are unique
- AI request IDs are unique
- invite `used_uses` cannot exceed `total_uses`
- feedback ticket numbers are generated through `feedback_ticket_counters`
- invite events and AI usage records should be retained for auditability

## Required Server Environment

Use `.env.example` as the source of truth. Fill these only in `.env.local` locally or the deployment platform's server-side environment settings:

- `DATABASE_URL`
- `CAREERDECK_OWNER_EMAIL`
- `CAREERDECK_OWNER_PASSWORD_HASH`
- `CAREERDECK_SESSION_SECRET`
- `CAREERDECK_INVITE_HASH_SECRET`
- `CAREERDECK_FEEDBACK_LOOKUP_SECRET`

AI is optional until production AI access is ready. Configure only a server-side provider key:

- `CAREERDECK_AI_PROVIDER`
- `CAREERDECK_AI_API_KEY`
- `CAREERDECK_AI_BASE_URL`
- `OPENAI_API_KEY`
- `CAREERDECK_AI_MODEL`
- `CAREERDECK_AI_MAX_INPUT_CHARS`
- `CAREERDECK_AI_MAX_OUTPUT_TOKENS`
- `CAREERDECK_AI_TIMEOUT_MS`

Never place these values in browser code, HTML, `localStorage`, Git commits, screenshots, or public documentation. For mainland production, confirm the selected provider permits the intended users and data handling before adding a real key.

## Admin Bootstrap

Generate the owner password hash locally:

```powershell
$env:CAREERDECK_ADMIN_PASSWORD="replace-with-a-long-password"
npm run admin:hash
Remove-Item Env:\CAREERDECK_ADMIN_PASSWORD
```

Set the generated value as `CAREERDECK_OWNER_PASSWORD_HASH`.

For the first production owner:

- `CAREERDECK_OWNER_EMAIL`: owner email
- `CAREERDECK_OWNER_PASSWORD_HASH`: generated scrypt hash
- `CAREERDECK_SESSION_SECRET`: long random secret

The admin login page is:

- `/admin/login`

Only authenticated admin or owner sessions may access:

- `/admin`
- `/admin/invite-codes`
- `/admin/ai-usage`
- `/admin/feedback`
- `/admin/settings`

## Local Verification Commands

Use the bundled Node runtime when running on this Windows workspace:

```powershell
$nodeDir='C:\Users\12035\Documents\网站\.tools\node\node-v24.18.0-win-x64'
$env:Path="$nodeDir;$env:Path"
npm run typecheck
npm run lint
npm test
npm run build
npm run verify:preview
```

Full preflight:

```powershell
npm run verify
```

`verify:preview` checks public routes, protected admin redirects, and core API safety behavior through a production preview server at `http://127.0.0.1:3210`.

## Manual QA Before Stage 7B

Student routes:

- `/`
- `/templates`
- `/dashboard`
- `/editor/new?template=professional`
- `/invite`
- `/feedback`

Admin routes:

- `/admin/login`
- `/admin`
- `/admin/invite-codes`
- `/admin/ai-usage`
- `/admin/feedback`
- `/admin/settings`

Checks:

- templates open the Resume Studio editor
- Resume Studio local save, refresh restore, JSON export, and JSON import work
- invite page does not show paid upgrade or purchase language
- feedback submission returns a ticket number and lookup credential
- admin routes redirect anonymous users to `/admin/login`
- admin feedback does not expose internal notes to students
- AI route blocks requests without valid quota
- AI route does not leak `OPENAI_API_KEY`, Authorization headers, or server env names

## Invite-Code Test Plan

With a database configured and an owner admin logged in:

1. Open `/admin/invite-codes`.
2. Generate one code with default `3` AI uses.
3. Copy the raw code from the generation response.
4. Open `/invite` as a student.
5. Activate the code.
6. Confirm remaining AI uses show as `3`.
7. Refresh the page and confirm remaining uses are still server-owned.
8. Try the same code in another browser or cleared browser profile and confirm it cannot bind to a different student.

Do not delete invite records after use. Disable or extend them through admin actions so audit history remains intact.

## AI Three-Use Test Plan

With `DATABASE_URL`, a valid invite, and `OPENAI_API_KEY` configured:

1. Activate one invite code with `3` total uses.
2. Submit one successful AI resume request.
3. Confirm `remainingUses` decreases to `2`.
4. Submit two more successful requests.
5. Confirm the invite becomes exhausted and AI buttons are unavailable.
6. Force an AI failure or invalid input and confirm quota is not deducted.
7. Submit concurrent requests and confirm successful deductions never exceed the invite quota.

The current local preview without `DATABASE_URL` or `OPENAI_API_KEY` safely blocks AI and does not pretend to deduct quota.

## Feedback Test Plan

Student side:

1. Open `/feedback`.
2. Submit a required title and content.
3. Confirm a feedback ticket number is returned.
4. Open `/feedback/[ticketNumber]` with the lookup credential.
5. Confirm student-visible replies are shown and internal notes are hidden.

Admin side:

1. Log in through `/admin/login`.
2. Open `/admin/feedback`.
3. Filter by status and type.
4. Search by ticket number, title, or content.
5. Add a student-visible reply.
6. Add an internal note.
7. Confirm the student lookup page shows only the student-visible reply.

## Stage 7B Deployment Plan

Recommended next-stage path:

1. Choose deployment host: Vercel is the simplest fit for this Next.js app.
2. Choose PostgreSQL: Neon or Supabase are suitable managed Postgres options.
3. Create the production database.
4. Apply all SQL migrations in order.
5. Configure server-only environment variables in the deployment host.
6. Deploy the Next.js app.
7. Visit the deployment URL and run manual route checks.
8. Create the owner admin hash and log in.
9. Generate a test invite code.
10. Activate the invite as a student.
11. Configure `OPENAI_API_KEY` only when ready to test real AI.
12. Run the AI quota test with a small input.
13. Configure a custom domain after the deployment URL works.

Cost note:

- CareerDeck code contains no payment system.
- Cloud platforms may have free tiers, but database storage, bandwidth, serverless usage, custom domain DNS, and AI API usage can become paid depending on provider terms and usage.
- Do not enter `OPENAI_API_KEY` until you are ready to spend API credits on real AI calls.

## Security Preflight

Before public deployment:

- run `npm run verify`
- search shipped code for `OPENAI_API_KEY`, `sk-`, and `Authorization: Bearer`
- confirm no paid CTA text appears in student UI
- confirm `/admin/*` routes redirect anonymous users
- confirm admin APIs reject anonymous requests
- confirm feedback lookup hides internal notes
- confirm AI requests require server-side invite quota
- confirm `.env.local` is ignored by Git
- confirm generated invite raw codes are copied only once and not stored in public docs

## Remaining Risks

- Production PostgreSQL concurrency must be tested after cloud migration.
- Screenshot binary storage is not connected yet; only metadata validation exists.
- Feedback email notification is not wired.
- JD matching is a reserved adapter, not a real matching skill yet.
- Cloud resume saving is not implemented by design; current resume drafts are local/browser-owned.
- Real AI cost depends on the model, token limits, and actual student usage.
- A real mobile-device visual pass is still useful before launch; CSS breakpoints exist, but the in-app browser viewport override did not provide a reliable narrow screenshot in Stage 6F.
