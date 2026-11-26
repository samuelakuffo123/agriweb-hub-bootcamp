# GitHub App Setup

## Create app

Create a GitHub App in the boot camp organization.

## Recommended permissions

Repository permissions:
- Administration: Read & write (create repos from templates, manage collaborators)
- Contents: Read (template access/read metadata as needed)
- Metadata: Read
- Actions: Read & write (optional workflow dispatch)
- Workflows: Read & write (if updating workflow files)

Organization permissions:
- Members: Read-only (optional for username validation)

## Webhook

- Webhook URL: `https://<your-domain>/api/github/webhook`
- Webhook secret: set `GITHUB_WEBHOOK_SECRET`
- Subscribe to:
  - `Push`
  - `Workflow run` (optional if using workflow_run events)

## Installation

Install the app on the organization containing template repositories and assignment repos. Record installation ID as `GITHUB_INSTALLATION_ID` or store per boot camp in `github_installations`.

## Environment

- `GITHUB_APP_ID`
- `GITHUB_APP_PRIVATE_KEY` (PEM; escape newlines as `\n` in env files)
- `GITHUB_WEBHOOK_SECRET`
- `GITHUB_ORG`
- `GITHUB_INSTALLATION_ID`

## Template repositories

Each assignment references `template_repo` as `owner/name`. The template must be accessible to the app installation. Repos are created private by default.

## Security notes

- Never give participants admin access.
- Do not expose app private key to client or Actions workflows.
- Verify webhook signatures before processing.
- Treat workflow output from participant repos as untrusted data.
