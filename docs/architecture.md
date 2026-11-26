# Architecture

## Overview

The Git Boot Camp Platform is a Next.js App Router application with server-side API routes, Supabase PostgreSQL/Auth/RLS, and GitHub App integration.

## Core components

- **Frontend/UI**: Next.js App Router, Tailwind, shadcn-style UI components, Recharts-ready analytics.
- **Auth & DB**: Supabase Auth for identity; PostgreSQL for all domain data; RLS for row-level authorization.
- **GitHub integration**: GitHub App for repository provisioning, collaborator management, and webhook ingestion.
- **Deadline enforcement**: Vercel Cron calls `/api/cron/deadlines` every minute. Enforcement is idempotent and server-side. Submission acceptance is independently validated on webhook receipt.
- **Grading**: GitHub Actions workflows in assignment templates can POST results to `/api/grading/callback` with a shared secret. Results are stored by commit SHA.

## Data flow

1. Admin creates assignment in Supabase.
2. Admin publishes assignment; server uses GitHub App installation token to create private repos from template and grant participant write access.
3. Participant pushes to GitHub repo.
4. GitHub sends `push` webhook to `/api/github/webhook`.
5. Server verifies `X-Hub-Signature-256`, dedupes by `X-GitHub-Delivery`, resolves repo/assignment/participant, records push event and commits.
6. Server compares trusted `received_at` (and optional grace) against assignment deadline or participant extension. Accepted pushes create accepted submissions; late pushes create late/rejected records and notifications.
7. Cron/job enforces deadlines by revoking collaborator write access and marking assignment closed. Audit logs capture every lock/override.
8. Grading workflow reports back results by commit SHA; dashboard displays status.

## Timing policy

- **event_at**: GitHub head commit timestamp when available (informational only).
- **received_at**: server timestamp when webhook is received/processed; authoritative for deadline acceptance.
- **commit author date**: never used as acceptance proof.
- **grace period**: `DEADLINE_GRACE_SECONDS`, default 0.

## Security model

- Supabase RLS enforces participant isolation and staff access.
- Server routes use admin/service role only after role checks.
- Webhook signature verification uses timing-safe comparison.
- GitHub App private key and service role key are server-only env vars.
- Audit log records admin actions, overrides, and deadline enforcement.
- Participant code/workflows treated as untrusted; secrets must not be exposed to workflows.

## Reliability

- Webhook deliveries deduped by delivery ID unique constraint.
- Repository provisioning checks for existing repos and upserts DB records.
- Deadline enforcement is retryable; 404 collaborator removal treated as already locked.
- Cron endpoint protected by `CRON_SECRET`.
