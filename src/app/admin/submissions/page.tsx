import { AppShell } from "@/components/dashboard/app-shell";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { SubmissionStatusBadge } from "@/components/status-badge";
import { formatDateTime } from "@/lib/utils";

export default async function AdminSubmissionsPage() {
  const profile = await requireRole(["super_admin", "organizer"]);
  const admin = createAdminClient();
  const { data } = await admin
    .from("submissions")
    .select("id, status, is_accepted, is_late, commit_sha, branch, received_at, score, repo:repositories(repo_full_name, repo_url), profile:profiles(full_name, github_username), assignment:assignments(title)")
    .order("received_at", { ascending: false })
    .limit(200);
  return (
    <AppShell profile={profile} title="Submissions">
      <div className="panel p-5">
        <div className="mb-4 flex items-center justify-between">
          <p className="text-sm text-muted">All push-derived submissions. Acceptance is based on trusted server receipt time and deadline/extension rules.</p>
          <a href="/api/admin/submissions/export" className="text-sm text-accent hover:underline">Export CSV</a>
        </div>
        <div className="overflow-auto">
          <table className="w-full text-sm">
            <thead className="text-muted"><tr className="border-b"><th className="p-2 text-left">Participant</th><th className="p-2 text-left">Assignment</th><th className="p-2 text-left">Repository</th><th className="p-2 text-left">Commit</th><th className="p-2 text-left">Status</th><th className="p-2 text-left">Received</th></tr></thead>
            <tbody>
              {(data || []).map((r: any) => ( // eslint-disable-line @typescript-eslint/no-explicit-any
                <tr key={r.id} className="border-b border-border/50">
                  <td className="p-2"><div className="font-medium">{r.profile?.full_name}</div><div className="text-xs text-muted">{r.profile?.github_username}</div></td>
                  <td className="p-2">{r.assignment?.title}</td>
                  <td className="p-2">{r.repo?.repo_url ? <a className="text-accent hover:underline" href={r.repo.repo_url} target="_blank">{r.repo.repo_full_name}</a> : "—"}</td>
                  <td className="p-2 font-mono text-xs">{r.commit_sha?.slice(0, 7)}</td>
                  <td className="p-2"><SubmissionStatusBadge status={r.status} /></td>
                  <td className="p-2 text-muted">{formatDateTime(r.received_at)}</td>
                </tr>
              ))}
              {!data?.length && <tr><td colSpan={6} className="p-8 text-center text-muted">No submissions recorded yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
