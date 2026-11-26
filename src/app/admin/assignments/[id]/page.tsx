import { notFound } from "next/navigation";
import { AppShell } from "@/components/dashboard/app-shell";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { AssignmentStatusBadge, SubmissionStatusBadge } from "@/components/status-badge";
import { formatDateTime } from "@/lib/utils";
import { AssignmentActions } from "@/components/assignments/assignment-actions";

export default async function AssignmentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const profile = await requireRole(["super_admin", "organizer"]);
  const { id } = await params;
  const admin = createAdminClient();
  const { data: assignment } = await admin.from("assignments").select("*, bootcamp:bootcamps(name, github_org)").eq("id", id).single();
  if (!assignment) notFound();
  const { data: aps } = await admin
    .from("assignment_participants")
    .select("participant_id, status, latest_commit_sha, accepted_submission_at, score, extension_deadline_at, profile:profiles(full_name, email, github_username), repository:repositories(repo_full_name, repo_url, provision_status, write_access_granted)")
    .eq("assignment_id", id)
    .order("created_at", { ascending: true });

  return (
    <AppShell profile={profile} title={assignment.title}>
      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <div className="panel p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2"><AssignmentStatusBadge status={assignment.status} /><span className="text-sm text-muted">{assignment.bootcamp?.name}</span></div>
                <p className="mt-3 text-sm text-muted whitespace-pre-wrap">{assignment.description || assignment.instructions}</p>
              </div>
            </div>
            <dl className="mt-4 grid gap-3 sm:grid-cols-2 text-sm">
              <div><dt className="text-muted">Deadline</dt><dd>{formatDateTime(assignment.deadline_at)}</dd></div>
              <div><dt className="text-muted">Template</dt><dd className="font-mono text-xs">{assignment.template_repo}</dd></div>
              <div><dt className="text-muted">Starts</dt><dd>{formatDateTime(assignment.starts_at)}</dd></div>
              <div><dt className="text-muted">Max score</dt><dd>{assignment.max_score}</dd></div>
            </dl>
          </div>

          <div className="panel p-5">
            <h2 className="font-medium mb-3">Participant submissions</h2>
            <div className="overflow-auto">
              <table className="w-full text-sm">
                <thead className="text-muted"><tr className="border-b"><th className="text-left p-2">Participant</th><th className="text-left p-2">Repo</th><th className="text-left p-2">Status</th><th className="text-left p-2">Accepted</th><th className="text-left p-2">Score</th></tr></thead>
                <tbody>
                  {(aps || []).map((row: any) => ( // eslint-disable-line @typescript-eslint/no-explicit-any
                    <tr key={row.participant_id} className="border-b border-border/50">
                      <td className="p-2"><div className="font-medium">{row.profile?.full_name}</div><div className="text-xs text-muted">{row.profile?.github_username || row.profile?.email}</div></td>
                      <td className="p-2">{row.repository?.repo_url ? <a className="text-accent hover:underline" href={row.repository.repo_url} target="_blank">{row.repository.repo_full_name}</a> : <span className="text-muted">Not provisioned</span>}</td>
                      <td className="p-2"><SubmissionStatusBadge status={row.status} /></td>
                      <td className="p-2 text-muted">{formatDateTime(row.accepted_submission_at)}</td>
                      <td className="p-2">{row.score ?? "—"}</td>
                    </tr>
                  ))}
                  {!aps?.length && <tr><td colSpan={5} className="p-6 text-center text-muted">No participants assigned.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        <div className="space-y-4">
          <AssignmentActions assignmentId={assignment.id} status={assignment.status} />
          <div className="panel p-4 text-sm text-muted">
            <div className="font-medium text-foreground mb-2">Operational notes</div>
            <ul className="list-disc pl-5 space-y-1">
              <li>Publishing creates private repos and grants participant write access.</li>
              <li>Deadline enforcement removes participant write access and marks assignment closed.</li>
              <li>Submission acceptance is validated server-side by webhook receipt time and deadline/extension.</li>
            </ul>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
