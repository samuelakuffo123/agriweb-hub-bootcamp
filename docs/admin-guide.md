# Administrator Guide

## Initial setup

1. Configure Supabase, GitHub App, and Vercel env vars.
2. Apply database migrations.
3. Promote first user to `super_admin` in `profiles`.
4. Create a boot camp and set its GitHub organization.

## Participants

- Add participants through admin API/UI.
- CSV import endpoint: `POST /api/admin/participants/import` with `file`.
- Required: full name, email. Recommended: GitHub username.
- GitHub usernames are validated for format and uniqueness in profile records.
- Deactivate participants by setting `active=false`.

## Assignments

- Create assignment with title, instructions, objectives, start/deadline, template repo, max score, and test config.
- Publish to provision private repos for all eligible boot camp participants.
- Provisioning is idempotent; existing repos are reused.

## Monitoring

- Submissions page shows push-derived submission records.
- Assignment detail shows per-participant repo, status, accepted time, and score.
- Export CSV via `/api/admin/submissions/export`.

## Deadline overrides

- Use assignment actions to extend/reopen deadline.
- Provide reason; reason is stored in `deadline_overrides` and `audit_logs`.
- Individual extension grants extension deadline and restores collaborator write access.

## Manual grading

For non-automated assignments, record score/feedback through admin workflows or direct grading records (extend UI as needed). Automated results should come through grading callback.
