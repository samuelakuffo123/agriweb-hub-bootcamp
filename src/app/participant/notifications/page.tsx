import { AppShell } from "@/components/dashboard/app-shell";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatDateTime } from "@/lib/utils";

export default async function NotificationsPage() {
  const profile = await requireRole(["participant", "organizer", "super_admin"]);
  const admin = createAdminClient();
  const { data } = await admin.from("notifications").select("id,type,title,body,created_at,read_at").eq("user_id", profile.id).order("created_at", { ascending: false }).limit(100);
  return (
    <AppShell profile={profile} title="Notifications">
      <div className="panel p-5 space-y-3">
        {(data || []).map((n: any) => ( // eslint-disable-line @typescript-eslint/no-explicit-any
          <div key={n.id} className={`rounded-md border px-4 py-3 ${n.read_at ? "bg-surface2/20" : "bg-surface2/50"}`}>
            <div className="flex items-center justify-between gap-4"><div className="font-medium text-sm">{n.title}</div><div className="text-xs text-muted">{formatDateTime(n.created_at)}</div></div>
            <div className="text-sm text-muted mt-1">{n.body}</div>
          </div>
        ))}
        {!data?.length && <div className="text-sm text-muted text-center py-8">No notifications.</div>}
      </div>
    </AppShell>
  );
}
