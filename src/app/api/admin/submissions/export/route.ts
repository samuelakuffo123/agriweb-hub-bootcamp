import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  await requireRole(["super_admin", "organizer"]);
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("submissions")
    .select("received_at,status,is_accepted,is_late,commit_sha,branch,score,profile:profiles(full_name,email,github_username),assignment:assignments(title),repo:repositories(repo_full_name,repo_url)")
    .order("received_at", { ascending: false })
    .limit(5000);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const header = ["participant_name","email","github_username","assignment","repository","repo_url","commit","branch","status","accepted","late","score","received_at"];
  type Row = { profile?: { full_name?: string; email?: string; github_username?: string } | null; assignment?: { title?: string } | null; repo?: { repo_full_name?: string; repo_url?: string } | null; commit_sha?: string; branch?: string; status?: string; is_accepted?: boolean; is_late?: boolean; score?: number | null; received_at?: string };
  const rows = ((data || []) as unknown as Row[]).map((r) => [r.profile?.full_name, r.profile?.email, r.profile?.github_username, r.assignment?.title, r.repo?.repo_full_name, r.repo?.repo_url, r.commit_sha, r.branch, r.status, r.is_accepted, r.is_late, r.score, r.received_at]);
  const csv = [header, ...rows].map(row => row.map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
  return new NextResponse(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": "attachment; filename=submissions.csv" } });
}
