import { notFound } from "next/navigation";
import { AppShell } from "@/components/dashboard/app-shell";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { SubmissionStatusBadge, AssignmentStatusBadge } from "@/components/status-badge";
import { formatDateTime } from "@/lib/utils";

export default async function ParticipantAssignmentDetail({ params }: { params: Promise<{ id: string }> }) {
  const profile = await requireRole(["participant", "organizer", "super_admin"]);
  const { id } = await params;
  const admin = createAdminClient();
  const { data: ap } = await admin
    .from("assignment_participants")
    .select("*, assignment:assignments(*), repository:repositories(*)")
    .eq("assignment_id", id)
    .eq("participant_id", profile.id)
    .maybeSingle();
  if (!ap || !ap.assignment) notFound();
  const a: any = ap.assignment; // eslint-disable-line @typescript-eslint/no-explicit-any
  const repo: any = ap.repository; // eslint-disable-line @typescript-eslint/no-explicit-any
  const { data: submissions } = await admin.from("submissions").select("commit_sha, status, is_accepted, is_late, received_at, branch, score, feedback").eq("assignment_id", id).eq("participant_id", profile.id).order("received_at", { ascending: false }).limit(20);
  const { data: grading } = await admin.from("grading_results").select("commit_sha, status, score, passed_tests, failed_tests, total_tests, feedback, created_at").eq("assignment_id", id).eq("participant_id", profile.id).order("created_at", { ascending: false }).limit(10);

  return (
    <AppShell profile={profile} title={a.title}>
      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <div className="panel p-5">
            <div className="flex flex-wrap gap-2 mb-3"><AssignmentStatusBadge status={a.status} /><SubmissionStatusBadge status={ap.status} /></div>
            <p className="text-sm text-muted whitespace-pre-wrap">{a.description}</p>
            <h3 className="mt-4 font-medium">Instructions</h3>
            <p className="text-sm text-muted whitespace-pre-wrap mt-1">{a.instructions || "No instructions provided."}</p>
            <h3 className="mt-4 font-medium">Learning objectives</h3>
            <ul className="mt-1 list-disc pl-5 text-sm text-muted">{(a.learning_objectives || []).map((o: string, i: number) => <li key={i}>{o}</li>)}</ul>
          </div>
          <div className="panel p-5">
            <h3 className="font-medium mb-3">Submission history</h3>
            <div className="space-y-2">
              {(submissions || []).map((s: any, idx: number) => ( // eslint-disable-line @typescript-eslint/no-explicit-any
                <div key={idx} className="flex items-center justify-between rounded-md border bg-surface2/30 px-3 py-2 text-sm">
                  <div><span className="font-mono text-xs">{s.commit_sha?.slice(0,7)}</span> <span className="text-muted">· {s.branch}</span></div>
                  <div className="flex items-center gap-3"><SubmissionStatusBadge status={s.status} /><span className="text-muted text-xs">{formatDateTime(s.received_at)}</span></div>
                </div>
              ))}
              {!submissions?.length && <div className="text-sm text-muted">No pushes recorded yet. Push to your assigned repository to submit.</div>}
            </div>
          </div>
          <div className="panel p-5">
            <h3 className="font-medium mb-3">Grading results</h3>
            <div className="space-y-2">
              {(grading || []).map((g: any, i: number) => ( // eslint-disable-line @typescript-eslint/no-explicit-any
                <div key={i} className="rounded-md border bg-surface2/30 px-3 py-2 text-sm">
                  <div className="flex justify-between"><span className="font-mono text-xs">{g.commit_sha?.slice(0,7)}</span><span className={g.status === "passed" ? "text-accent" : g.status === "failed" ? "text-danger" : "text-warning"}>{g.status}</span></div>
                  <div className="text-muted text-xs mt-1">Tests: {g.passed_tests}/{g.total_tests} passed · Score: {g.score ?? "—"}</div>
                  {g.feedback && <div className="text-xs mt-1">{g.feedback}</div>}
                </div>
              ))}
              {!grading?.length && <div className="text-sm text-muted">No grading results yet.</div>}
            </div>
          </div>
        </div>
        <div className="space-y-4">
          <div className="panel p-4 text-sm space-y-2">
            <div><div className="text-muted">Deadline</div><div>{formatDateTime(a.deadline_at)}</div></div>
            <div><div className="text-muted">Repository</div>{repo?.repo_url ? <a className="text-accent hover:underline break-all" href={repo.repo_url} target="_blank">{repo.repo_full_name}</a> : <div className="text-muted">Not provisioned yet</div>}</div>
            <div><div className="text-muted">Accepted submission</div><div>{formatDateTime(ap.accepted_submission_at)}</div></div>
            <div><div className="text-muted">Accepted commit</div><div className="font-mono text-xs">{ap.accepted_commit_sha?.slice(0,7) || "—"}</div></div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
