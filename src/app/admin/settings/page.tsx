import { AppShell } from "@/components/dashboard/app-shell";
import { requireRole } from "@/lib/auth";

export default async function AdminSettingsPage() {
  const profile = await requireRole(["super_admin"]);
  return (
    <AppShell profile={profile} title="Settings">
      <div className="grid gap-4 max-w-3xl">
        <div className="panel p-5">
          <h2 className="font-medium">GitHub integration</h2>
          <p className="mt-2 text-sm text-muted">Configure the GitHub App via environment variables: <code>GITHUB_APP_ID</code>, <code>GITHUB_APP_PRIVATE_KEY</code>, <code>GITHUB_WEBHOOK_SECRET</code>, <code>GITHUB_ORG</code>, <code>GITHUB_INSTALLATION_ID</code>. Install the app on your boot camp organization and grant repository administration, contents read, metadata read, actions read/write as needed, and webhook subscriptions for push/workflow_run.</p>
        </div>
        <div className="panel p-5">
          <h2 className="font-medium">Deadline enforcement</h2>
          <p className="mt-2 text-sm text-muted">Vercel Cron calls <code>/api/cron/deadlines</code> every minute with <code>Authorization: Bearer $CRON_SECRET</code>. Deadline enforcement is idempotent and server-side. GitHub permission revocation is verified and recorded in audit logs; late pushes are independently rejected by submission validation.</p>
        </div>
        <div className="panel p-5">
          <h2 className="font-medium">Security</h2>
          <p className="mt-2 text-sm text-muted">RLS is enabled on all tables. Service role key is used only in trusted server routes. Webhook signatures are verified with timing-safe comparison. Audit logs capture overrides and administrative actions.</p>
        </div>
      </div>
    </AppShell>
  );
}
