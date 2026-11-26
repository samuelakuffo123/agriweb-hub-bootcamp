import Link from "next/link";
import { AppShell } from "@/components/dashboard/app-shell";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { AssignmentStatusBadge } from "@/components/status-badge";
import { formatDateTime } from "@/lib/utils";

export default async function AdminAssignmentsPage() {
  const profile = await requireRole(["super_admin", "organizer"]);
  const admin = createAdminClient();
  const { data: assignments } = await admin.from("assignments").select("id, title, category, difficulty, status, starts_at, deadline_at, template_repo").order("created_at", { ascending: false }).limit(100);
  return (
    <AppShell profile={profile} title="Assignments">
      <div className="panel p-5">
        <div className="mb-4 flex items-center justify-between">
          <p className="text-sm text-muted">Create, publish, duplicate, and manage assignments. Publishing provisions per-participant private repositories.</p>
          <Link href="/admin/assignments/new" className="rounded-md bg-accent px-3 py-2 text-sm font-medium text-black">New assignment</Link>
        </div>
        <Table>
          <THead><TR><TH>Title</TH><TH>Status</TH><TH>Deadline</TH><TH>Template</TH><TH></TH></TR></THead>
          <TBody>
            {(assignments || []).map((a) => (
              <TR key={a.id}>
                <TD><div className="font-medium">{a.title}</div><div className="text-xs text-muted">{a.category} · {a.difficulty}</div></TD>
                <TD><AssignmentStatusBadge status={a.status} /></TD>
                <TD className="text-muted">{formatDateTime(a.deadline_at)}</TD>
                <TD className="text-muted">{a.template_repo}</TD>
                <TD><Link href={`/admin/assignments/${a.id}`} className="text-accent hover:underline">Open</Link></TD>
              </TR>
            ))}
            {!assignments?.length && <TR><TD colSpan={5} className="text-center py-8 text-muted">No assignments yet.</TD></TR>}
          </TBody>
        </Table>
      </div>
    </AppShell>
  );
}
