import { AppShell } from "@/components/dashboard/app-shell";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";

export default async function ParticipantsPage() {
  const profile = await requireRole(["super_admin", "organizer"]);
  const admin = createAdminClient();
  const { data: participants } = await admin
    .from("profiles")
    .select("id, full_name, email, github_username, role, active, created_at")
    .order("created_at", { ascending: false })
    .limit(200);

  return (
    <AppShell profile={profile} title="Participants">
      <div className="panel p-5">
        <div className="mb-4 flex items-center justify-between">
          <p className="text-sm text-muted">Manage participant accounts, GitHub usernames, and boot camp membership. Admin API endpoints support create/import/update; wire UI forms to <code>/api/admin/participants</code>.</p>
        </div>
        <Table>
          <THead><TR><TH>Name</TH><TH>Email</TH><TH>GitHub</TH><TH>Role</TH><TH>Status</TH><TH>Registered</TH></TR></THead>
          <TBody>
            {(participants || []).map((p) => (
              <TR key={p.id}>
                <TD className="font-medium">{p.full_name}</TD>
                <TD>{p.email}</TD>
                <TD className="text-muted">{p.github_username || "—"}</TD>
                <TD className="capitalize">{p.role.replace("_", " ")}</TD>
                <TD>{p.active ? <Badge variant="success">Active</Badge> : <Badge variant="danger">Inactive</Badge>}</TD>
                <TD className="text-muted">{formatDateTime(p.created_at)}</TD>
              </TR>
            ))}
            {!participants?.length && <TR><TD colSpan={6} className="text-muted py-8 text-center">No participants found.</TD></TR>}
          </TBody>
        </Table>
      </div>
    </AppShell>
  );
}
