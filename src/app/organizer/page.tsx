import { AppShell } from "@/components/dashboard/app-shell";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function OrganizerPage() {
  const profile = await requireRole(["organizer", "super_admin"]);
  const admin = createAdminClient();
  const { data: memberships } = await admin.from("bootcamp_members").select("bootcamp_id").eq("user_id", profile.id);
  const bootcampIds = (memberships || []).map((m) => m.bootcamp_id);
  let assignmentsCount = 0;
  let pendingCount = 0;
  if (bootcampIds.length) {
    const { data: asgs } = await admin.from("assignments").select("id").in("bootcamp_id", bootcampIds);
    const ids = (asgs || []).map((a) => a.id);
    assignmentsCount = ids.length;
    if (ids.length) {
      const pending = await admin.from("assignment_participants").select("id", { count: "exact", head: true }).in("assignment_id", ids).in("status", ["not_started", "in_progress"]);
      pendingCount = pending.count ?? 0;
    }
  }
  return (
    <AppShell profile={profile} title="Organizer overview">
      <div className="grid gap-4 sm:grid-cols-2">
        <Card><CardHeader><CardTitle className="text-sm text-muted">Assignments</CardTitle></CardHeader><CardContent><div className="text-3xl font-semibold">{assignmentsCount}</div></CardContent></Card>
        <Card><CardHeader><CardTitle className="text-sm text-muted">Pending participants</CardTitle></CardHeader><CardContent><div className="text-3xl font-semibold">{pendingCount}</div></CardContent></Card>
      </div>
    </AppShell>
  );
}
