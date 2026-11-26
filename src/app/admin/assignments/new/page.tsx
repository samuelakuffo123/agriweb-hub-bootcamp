import { AppShell } from "@/components/dashboard/app-shell";
import { requireRole } from "@/lib/auth";
import { AssignmentForm } from "@/components/assignments/assignment-form";
import { createAdminClient } from "@/lib/supabase/admin";

export default async function NewAssignmentPage() {
  const profile = await requireRole(["super_admin", "organizer"]);
  const admin = createAdminClient();
  const { data: bootcamps } = await admin.from("bootcamps").select("id, name").order("name");
  return (
    <AppShell profile={profile} title="New assignment">
      <div className="panel p-5 max-w-4xl">
        <AssignmentForm bootcamps={(bootcamps || []) as { id: string; name: string }[]} />
      </div>
    </AppShell>
  );
}
