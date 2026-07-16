# CareerDeck Stage 7B Public Deployment

## Objective

Stage 7B moves CareerDeck from local preview toward a public deployment while preserving the free-product rules and server-side security model.

This document is the active deployment runbook. It records what is already prepared locally, what must be done in the cloud dashboard, and how to verify the deployed site before sharing it.

## Current Local Status

Completed in Stage 7B preparation:

- Added `npm run db:migrate`.
- Added `npm run deploy:check`.
- Added `npm run deploy:preflight`.
- Added a local `.env.local` `CAREERDECK_FEEDBACK_LOOKUP_SECRET`.
- Ran local database migration against the configured database.
- Confirmed the configured database has the required CareerDeck tables.

Current database check result:

- connected database: `careerdeck_dev`
- migration ledger: `careerdeck_migrations`
- required tables present:
  - `students`
  - `admin_users`
  - `invite_codes`
  - `invite_code_events`
  - `ai_usage_records`
  - `feedback_tickets`
  - `feedback_replies`
  - `feedback_attachments`
  - `feedback_ticket_counters`

`OPENAI_API_KEY` is intentionally not set yet. Do not add it until real AI quota testing is ready.

## Current Deployment Attempt

2026-07-14 status:

- `npm run verify` passed locally.
- `npm run deploy:check` passed against the local PostgreSQL database.
- Git remote is configured as `https://github.com/5c2k2f6ffm-create/careerdeck.git`.
- Local `HEAD` matches GitHub `main` at `0aa6d665247b93878f9e88f49c1c8f1519cfb5c0`.
- Vercel CLI 55.0.0 was installed outside the repository at `.tools/vercel-cli`.
- Vercel API network connectivity was confirmed.
- Vercel CLI has no authenticated account/token on this machine.
- No production/cloud PostgreSQL `DATABASE_URL` has been provided yet.
- `OPENAI_API_KEY` is intentionally not set yet.

## Deployment Blockers

These are not code blockers, but they prevent a complete automated public deployment from this machine right now:

Because of those constraints, the safe next deployment route is:

1. authenticate Vercel with either a Vercel token or browser login
2. create or select a managed PostgreSQL database
3. apply CareerDeck migrations to the cloud database
4. add server-only environment variables in Vercel Project Settings
5. deploy through Vercel CLI or Vercel's dashboard import flow
6. run post-deploy checks

## Recommended Cloud Path

Recommended host:

- Vercel for the Next.js application.

Recommended database:

- Neon or Supabase Postgres.
- For Neon and other serverless-friendly Postgres providers, use the pooled connection string when available.

Official references:

- Vercel project environment variables: `https://vercel.com/docs/environment-variables`
- Vercel project settings: `https://vercel.com/docs/project-configuration/project-settings`
- Next.js environment variables: `https://nextjs.org/docs/app/guides/environment-variables`
- Neon connection pooling: `https://neon.com/docs/connect/connection-pooling`
- Neon manual Vercel connection guide: `https://neon.com/docs/guides/vercel-manual`

## Vercel Project Settings

When importing the project into Vercel:

- Framework preset: Next.js
- Root directory: project root
- Build command: `npm run build`
- Install command: default `npm install`
- Output directory: leave default

Server-only environment variables:

```text
DATABASE_URL
CAREERDECK_OWNER_EMAIL
CAREERDECK_OWNER_PASSWORD_HASH
CAREERDECK_SESSION_SECRET
CAREERDECK_INVITE_HASH_SECRET
CAREERDECK_FEEDBACK_LOOKUP_SECRET
```

Optional AI variables:

```text
CAREERDECK_AI_PROVIDER
CAREERDECK_AI_API_KEY
CAREERDECK_AI_BASE_URL
OPENAI_API_KEY
CAREERDECK_AI_MODEL
CAREERDECK_AI_MAX_INPUT_CHARS
CAREERDECK_AI_MAX_OUTPUT_TOKENS
CAREERDECK_AI_TIMEOUT_MS
```

Do not prefix secrets with `NEXT_PUBLIC_`. Anything with `NEXT_PUBLIC_` can become available to browser code in a Next.js app.

Provider presets use OpenAI-compatible Chat Completions requests. For mainland production, configure a provider that explicitly permits the intended users and data handling. Example server-only configurations:

```text
CAREERDECK_AI_PROVIDER=deepseek
CAREERDECK_AI_API_KEY=<server-only-key>
CAREERDECK_AI_BASE_URL=https://api.deepseek.com
CAREERDECK_AI_MODEL=deepseek-chat
```

```text
CAREERDECK_AI_PROVIDER=qwen
CAREERDECK_AI_API_KEY=<server-only-key>
CAREERDECK_AI_BASE_URL=https://dashscope.aliyuncs.com/compatible-mode/v1
CAREERDECK_AI_MODEL=qwen-plus
```

## Cloud Database Migration

After creating the cloud database and setting `DATABASE_URL` locally or in the shell:

```powershell
$nodeDir='C:\Users\12035\Documents\网站\.tools\node\node-v24.18.0-win-x64'
$env:Path="$nodeDir;$env:Path"
npm run db:migrate
npm run deploy:check
```

If running migrations from Vercel is preferred later, add a controlled deployment job or run the migration from a trusted local machine with the production `DATABASE_URL`. Do not expose the connection string in logs or screenshots.

## Post-Deploy Verification

After Vercel provides a deployment URL:

Student pages:

- `/`
- `/templates`
- `/dashboard`
- `/editor/new?template=professional`
- `/invite`
- `/feedback`

Admin pages:

- `/admin/login`
- `/admin`
- `/admin/invite-codes`
- `/admin/ai-usage`
- `/admin/feedback`
- `/admin/settings`

Required behavior:

- public pages return HTTP 200
- protected admin pages redirect anonymous users to `/admin/login`
- owner admin can log in with `CAREERDECK_OWNER_EMAIL` and the password that matches `CAREERDECK_OWNER_PASSWORD_HASH`
- invite generation works in `/admin/invite-codes`
- invite activation works in `/invite`
- feedback submission creates a ticket number
- admin feedback can reply without exposing internal notes to students
- AI route blocks requests without quota
- no OpenAI key, database URL, session secret, or Authorization header appears in browser code or API responses

## AI Enablement Timing

Do not set a production AI provider key until all of these are true:

- production database migrations are applied
- invite generation works
- invite activation works
- AI route blocks exhausted or missing quota
- admin can inspect AI usage records

Once ready, add the selected provider variables and keep the cost controls:

```text
CAREERDECK_AI_PROVIDER=deepseek
CAREERDECK_AI_API_KEY=<server-only-key>
CAREERDECK_AI_BASE_URL=https://api.deepseek.com
CAREERDECK_AI_MODEL=deepseek-chat
CAREERDECK_AI_MAX_INPUT_CHARS=6000
CAREERDECK_AI_MAX_OUTPUT_TOKENS=700
CAREERDECK_AI_TIMEOUT_MS=20000
```

Then test with one small AI request and confirm one successful request deducts exactly one use.

## Domain Setup

Domain setup should happen only after the default Vercel deployment URL is verified.

Possible domain directions:

- use a Vercel-provided preview/production URL first
- register a custom domain later
- choose a short name related to CareerDeck, such as `careerdeck`, `career-deck`, or a Chinese student-resume brand if available

Domain registration and DNS may involve third-party costs depending on the registrar.

## Stage 7B Exit Criteria

7B is complete only when:

- cloud database is created
- migrations are applied to the cloud database
- Vercel project is deployed
- server-only environment variables are configured in Vercel
- public deployment URL is verified
- admin login is verified
- invite generation and activation are verified
- feedback submission and admin reply are verified
- AI remains blocked until a valid invite quota exists
- OpenAI key is either intentionally absent or verified as server-only

## Current Next Action

Choose one path:

- Path A: provide a Vercel token and a production PostgreSQL `DATABASE_URL`, then continue with CLI deployment.
- Path B: log in to Vercel in the browser and import the GitHub repository through the dashboard.
- Path C: configure a cloud PostgreSQL provider first, then return to Vercel deployment.
- Path D: create a temporary public tunnel to the local production server for preview only; this is not a permanent production deployment.
