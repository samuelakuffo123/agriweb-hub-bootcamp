import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

const schema = z.object({
  full_name: z.string().min(2).optional(),
  github_username: z.string().min(1).nullable().optional(),
  active: z.boolean().optional(),
  role: z.enum(["participant", "organizer", "super_admin"]).optional(),
});

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const profile = await requireRole(["super_admin"]);
  const { id } = await params;
  const body = schema.parse(await request.json());
  const admin = createAdminClient();
  if (body.github_username) {
    const { data: existing } = await admin.from("profiles").select("id").ilike("github_username", body.github_username).neq("id", id).maybeSingle();
    if (existing) return NextResponse.json({ error: "GitHub username already associated with another account" }, { status: 409 });
  }
  const { error } = await admin.from("profiles").update(body).eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await admin.from("audit_logs").insert({ actor_id: profile.id, action: "participant.updated", entity_type: "profile", entity_id: id, details: body });
  return NextResponse.json({ ok: true });
}
