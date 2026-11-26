import Link from "next/link";
import { AppShell } from "@/components/dashboard/app-shell";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { SubmissionStatusBadge } from "@/components/status-badge";
import { formatDateTime } from "@/lib/utils";

export default async function ParticipantAssignmentsPage() {
  const profile = await requireRole(["participant", "organizer", "super_admin"]);
  const admin = createAdminClient();
  const { data } = await admin
    .from("assignment_participants")
    .select("status, accepted_submission_at, score, assignment:assignments(id,title,deadline_at,status,difficulty,category), repository:repositories(repo_url, repo_full_name)")
    .eq("participant_id", profile.id)
    .order("created_at", { ascending: false });
  return (
    <AppShell profile={profile} title="My assignments">
      <div className="grid gap-4">
        {(data || []).map((row: any) => ( // eslint-disable-line @typescript-eslint/no-explicit-any
          <div key={row.assignment?.id} className="panel p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2"><h2 className="font-medium">{row.assignment?.title}</h2><SubmissionStatusBadge status={row.status} /></div>
              <div className="text-sm text-muted mt-1">{row.assignment?.category} · {row.assignment?.difficulty} · Deadline {formatDateTime(row.assignment?.deadline_at)}</div>
              {row.repository?.repo_url && <a href={row.repository.repo_url} target="_blank" className="text-sm text-accent hover:underline">{row.repository.repo_full_name}</a>}
            </div>
            <div className="flex items-center gap-3">
              {row.score != null && <div className="text-sm text-muted">Score: <span className="text-foreground">{row.score}</span></div>}
              <Link href={`/participant/assignments/${row.assignment?.id}`} className="rounded-md border px-3 py-2 text-sm hover:bg-surface2">Details</Link>
            </div>
          </div>
        ))}
        {!data?.length && <div className="panel p-8 text-center text-muted">No assignments have been assigned to you yet.</div>}
      </div>
    </AppShell>
  );
}
