# Deployment

## Prerequisites

- Node.js 20+
- Supabase project
- GitHub organization and GitHub App
- Vercel project

## Environment variables

Copy `.env.example` to `.env.local` for local dev and configure the same values in Vercel/Supabase as appropriate.

Required for full functionality:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `GITHUB_APP_ID`
- `GITHUB_APP_PRIVATE_KEY`
- `GITHUB_WEBHOOK_SECRET`
- `GITHUB_ORG` or bootcamp-specific org
- `GITHUB_INSTALLATION_ID`
- `CRON_SECRET`

## Supabase setup

1. Create Supabase project.
2. Apply migrations in `supabase/migrations` in order.
3. Configure Auth email provider/invitations.
4. Create first super admin: sign up/invite user, then set `profiles.role='super_admin'` in SQL editor.
5. Ensure RLS remains enabled. Test policies with participant and organizer accounts.

## Vercel setup

1. Import the `git-bootcamp-platform` directory as a Vercel project.
2. Set environment variables.
3. Deploy. `vercel.json` schedules `/api/cron/deadlines` every minute.
4. Configure cron to send `Authorization: Bearer <CRON_SECRET>` header. If using Vercel Cron, use Vercel's cron secret mechanism or a proxy; alternatively call from Supabase scheduled function with the header.

## GitHub Actions grading callback

In assignment template workflows, post results to:

`POST /api/grading/callback`
`Authorization: Bearer $CRON_SECRET`

Payload includes assignment_id, participant_id, commit_sha, status, score, tests, feedback. Do not expose service role keys to workflows.

## Backup and recovery

- Enable Supabase PITR/backups per plan.
- Export audit logs and submissions periodically.
- Keep migrations in git; schema changes must be additive/migrated.
- Repository state remains in GitHub; database stores metadata and audit records.

## Operational checks

- Webhook deliveries return 2xx and dedupe duplicates.
- Cron endpoint returns enforced assignment count.
- Deadline overrides create `deadline_overrides` and `audit_logs` records.
- RLS prevents cross-participant reads.
