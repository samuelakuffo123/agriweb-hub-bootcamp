import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

const createSchema = z.object({
  email: z.string().email(),
  full_name: z.string().min(2),
  github_username: z.string().min(1).optional().nullable(),
  bootcamp_id: z.string().uuid().optional().nullable(),
  role: z.enum(["participant", "organizer", "super_admin"]).default("participant"),
  send_invite: z.boolean().default(true),
});

export async function GET() {
  await requireRole(["super_admin", "organizer"]);
  const admin = createAdminClient();
  const { data, error } = await admin.from("profiles").select("*").order("created_at", { ascending: false }).limit(500);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data });
}

export async function POST(request: Request) {
  const profile = await requireRole(["super_admin"]);
  const body = createSchema.parse(await request.json());
  const admin = createAdminClient();

  // validate GitHub username format lightly
  if (body.github_username && !/^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(body.github_username)) {
    return NextResponse.json({ error: "Invalid GitHub username format" }, { status: 400 });
  }
  if (body.github_username) {
    const { data: existing } = await admin.from("profiles").select("id").ilike("github_username", body.github_username).maybeSingle();
    if (existing) return NextResponse.json({ error: "GitHub username already associated with another account" }, { status: 409 });
  }

  const { data: invited, error: inviteErr } = await admin.auth.admin.inviteUserByEmail(body.email, {
    data: { full_name: body.full_name, role: body.role },
    redirectTo: process.env.NEXT_PUBLIC_APP_URL ? `${process.env.NEXT_PUBLIC_APP_URL}/login` : undefined,
  });
  if (inviteErr || !invited.user) return NextResponse.json({ error: inviteErr?.message || "Invite failed" }, { status: 500 });

  await admin.from("profiles").upsert({
    id: invited.user.id,
    email: body.email,
    full_name: body.full_name,
    github_username: body.github_username || null,
    role: body.role,
    active: true,
  });

  if (body.bootcamp_id) {
    await admin.from("bootcamp_members").upsert({ bootcamp_id: body.bootcamp_id, user_id: invited.user.id, member_role: body.role }, { onConflict: "bootcamp_id,user_id" });
  }

  await admin.from("audit_logs").insert({ actor_id: profile.id, action: "participant.invited", entity_type: "profile", entity_id: invited.user.id, details: { email: body.email, role: body.role } });
  return NextResponse.json({ ok: true, id: invited.user.id });
}
