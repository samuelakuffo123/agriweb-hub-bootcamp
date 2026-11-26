import { AppShell } from "@/components/dashboard/app-shell";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function AdminPage() {
  const profile = await requireRole(["super_admin"]);
  const admin = createAdminClient();
  const [participants, assignments, submissions, late] = await Promise.all([
    admin.from("profiles").select("id", { count: "exact", head: true }).eq("role", "participant"),
    admin.from("assignments").select("id", { count: "exact", head: true }),
    admin.from("submissions").select("id", { count: "exact", head: true }).eq("is_accepted", true),
    admin.from("submissions").select("id", { count: "exact", head: true }).eq("is_late", true),
  ]);

  const cards = [
    { label: "Participants", value: participants.count ?? 0 },
    { label: "Assignments", value: assignments.count ?? 0 },
    { label: "Accepted submissions", value: submissions.count ?? 0 },
    { label: "Late submissions", value: late.count ?? 0 },
  ];

  return (
    <AppShell profile={profile} title="Admin overview">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => (
          <Card key={c.label}><CardHeader><CardTitle className="text-sm text-muted">{c.label}</CardTitle></CardHeader><CardContent><div className="text-3xl font-semibold">{c.value}</div></CardContent></Card>
        ))}
      </div>
      <div className="mt-6 panel p-5 text-sm text-muted">
        Use the navigation to manage participants, assignments, submissions, and platform settings. Configure Supabase and GitHub App credentials in environment variables before using live integrations.
      </div>
    </AppShell>
  );
}
