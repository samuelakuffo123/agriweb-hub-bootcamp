import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

const schema = z.object({
  bootcamp_id: z.string().uuid(),
  title: z.string().min(2),
  description: z.string().default(""),
  instructions: z.string().default(""),
  learning_objectives: z.array(z.string()).default([]),
  category: z.string().default("general"),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]).default("beginner"),
  starts_at: z.string(),
  deadline_at: z.string(),
  max_score: z.number().int().min(0).default(100),
  template_repo: z.string().min(3),
  required_files: z.array(z.string()).default([]),
  grading_criteria: z.record(z.any()).default({}),
  test_config: z.record(z.any()).default({}),
  status: z.enum(["draft", "scheduled", "open"]).default("draft"),
});

export async function POST(request: Request) {
  const profile = await requireRole(["super_admin", "organizer"]);
  const body = schema.parse(await request.json());
  const admin = createAdminClient();

  if (profile.role === "organizer") {
    const { data: mem } = await admin.from("bootcamp_members").select("id").eq("bootcamp_id", body.bootcamp_id).eq("user_id", profile.id).maybeSingle();
    if (!mem) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const starts = new Date(body.starts_at).toISOString();
  const deadline = new Date(body.deadline_at).toISOString();
  if (new Date(deadline) <= new Date(starts)) return NextResponse.json({ error: "Deadline must be after start" }, { status: 400 });

  const { data, error } = await admin.from("assignments").insert({
    ...body,
    starts_at: starts,
    deadline_at: deadline,
    created_by: profile.id,
  }).select("id").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  await admin.from("audit_logs").insert({ actor_id: profile.id, action: "assignment.created", entity_type: "assignment", entity_id: data.id, details: { title: body.title } });
  return NextResponse.json({ id: data.id });
}
