# Git Boot Camp Platform

Production-oriented Next.js + Supabase + GitHub App platform for managing boot camp assignments, repository provisioning, push tracking, deadline enforcement, and automated grading.

This repository was bootstrapped from `agriweb-hub-bootcamp` and contains the Git Boot Camp platform implementation.

## Status

The application scaffold and core implementation are included. External integrations (Supabase, GitHub App, Vercel cron/auth) require configuration via environment variables and real service credentials.

## Quick start

1. `npm install`
2. Copy `.env.example` to `.env.local` and fill values.
3. Apply Supabase migrations in `supabase/migrations`.
4. `npm run dev`

## Key docs

- [Architecture](docs/architecture.md)
- [Deployment](docs/deployment.md)
- [GitHub App setup](docs/github-app-setup.md)
- [Admin guide](docs/admin-guide.md)
- [Participant guide](docs/participant-guide.md)

## Verification

- `npm test`
- `npm run typecheck`
- `npm run build` (requires Supabase public env vars for SSR pages)
