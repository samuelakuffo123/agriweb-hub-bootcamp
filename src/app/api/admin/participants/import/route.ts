import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

function parseCsv(text: string) {
  const lines = text.split(/\r?\n/).filter(Boolean);
  if (!lines.length) return [];
  const headers = lines[0].split(",").map((h: string) => h.trim().toLowerCase());
  return lines.slice(1).map((line: string) => {
    const vals = line.split(",").map((v: string) => v.trim());
    const row: Record<string, string> = {};
    headers.forEach((h, i) => { row[h] = vals[i] ?? ""; });
    return row;
  });
}

export async function POST(request: Request) {
  const profile = await requireRole(["super_admin"]);
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "CSV file required" }, { status: 400 });
  const text = await file.text();
  const rows = parseCsv(text);
  const admin = createAdminClient();
  const results: Array<Record<string, unknown>> = [];

  for (const row of rows) {
    const email = row.email;
    const full_name = row.full_name || row.name;
    const github_username = row.github_username || row.github || null;
    const bootcamp_id = row.bootcamp_id || null;
    if (!email || !full_name) { results.push({ email, status: "skipped", reason: "missing email/full_name" }); continue; }
    try {
      const { data: invited, error } = await admin.auth.admin.inviteUserByEmail(email, { data: { full_name, role: "participant" } });
      if (error || !invited.user) throw error || new Error("invite failed");
      await admin.from("profiles").upsert({ id: invited.user.id, email, full_name, github_username, role: "participant", active: true });
      if (bootcamp_id) await admin.from("bootcamp_members").upsert({ bootcamp_id, user_id: invited.user.id, member_role: "participant" }, { onConflict: "bootcamp_id,user_id" });
      results.push({ email, status: "invited", id: invited.user.id });
    } catch (e: unknown) {
      results.push({ email, status: "failed", error: e instanceof Error ? e.message : String(e) });
    }
  }

  await admin.from("audit_logs").insert({ actor_id: profile.id, action: "participants.imported", entity_type: "profile", details: { count: rows.length, results } });
  return NextResponse.json({ ok: true, results });
}
