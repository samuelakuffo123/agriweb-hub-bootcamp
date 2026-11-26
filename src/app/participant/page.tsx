import { AppShell } from "@/components/dashboard/app-shell";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SubmissionStatusBadge } from "@/components/status-badge";
import { formatDateTime } from "@/lib/utils";

export default async function ParticipantPage() {
  const profile = await requireRole(["participant", "super_admin", "organizer"]);
  const admin = createAdminClient();
  const { data: rows } = await admin
    .from("assignment_participants")
    .select("status, accepted_submission_at, assignment:assignments(id,title,deadline_at,status)")
    .eq("participant_id", profile.id)
    .order("created_at", { ascending: false })
    .limit(10);

  type Row = { status: import("@/types/domain").SubmissionStatus; assignment?: { id: string; title: string; deadline_at: string; status: string } | null };
  const items = (rows || []) as unknown as Row[];
  const active = items.filter((i) => ["open", "scheduled", "closing"].includes(i.assignment?.status ?? "")).length;
  const completed = items.filter((i) => ["submitted", "passed", "failed", "under_review"].includes(i.status)).length;
  const pending = items.filter((i) => ["not_started", "in_progress"].includes(i.status)).length;

  return (
    <AppShell profile={profile} title={`Welcome, ${profile.full_name.split(" ")[0] || "participant"}`}>
      <div className="grid gap-4 sm:grid-cols-3">
        <Card><CardHeader><CardTitle className="text-sm text-muted">Active</CardTitle></CardHeader><CardContent><div className="text-3xl font-semibold">{active}</div></CardContent></Card>
        <Card><CardHeader><CardTitle className="text-sm text-muted">Completed</CardTitle></CardHeader><CardContent><div className="text-3xl font-semibold">{completed}</div></CardContent></Card>
        <Card><CardHeader><CardTitle className="text-sm text-muted">Pending</CardTitle></CardHeader><CardContent><div className="text-3xl font-semibold">{pending}</div></CardContent></Card>
      </div>
      <div className="mt-6 panel p-5">
        <h2 className="font-medium mb-3">Recent assignments</h2>
        <div className="space-y-3">
          {items.length === 0 && <div className="text-sm text-muted">No assignments assigned yet.</div>}
          {items.map((i) => (
            <div key={i.assignment?.id} className="flex items-center justify-between rounded-md border bg-surface2/30 px-4 py-3">
              <div>
                <div className="font-medium">{i.assignment?.title}</div>
                <div className="text-xs text-muted">Deadline: {formatDateTime(i.assignment?.deadline_at)}</div>
              </div>
              <SubmissionStatusBadge status={i.status} />
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
