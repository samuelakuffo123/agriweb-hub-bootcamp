import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { getInstallationOctokit } from "@/lib/github/app";

const schema = z.object({
  new_deadline_at: z.string().datetime(),
  reason: z.string().min(3),
  participant_id: z.string().uuid().optional().nullable(),
  reopen: z.boolean().optional(),
});

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const profile = await requireRole(["super_admin", "organizer"]);
  const { id } = await params;
  const body = schema.parse(await request.json());
  const admin = createAdminClient();
  const { data: assignment } = await admin.from("assignments").select("id, deadline_at, bootcamp_id, status").eq("id", id).single();
  if (!assignment) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (body.participant_id) {
    await admin.from("assignment_participants").update({ extension_deadline_at: body.new_deadline_at }).eq("assignment_id", id).eq("participant_id", body.participant_id);
    // restore collaborator access if needed
    const { data: repo } = await admin.from("repositories").select("repo_full_name").eq("assignment_id", id).eq("participant_id", body.participant_id).maybeSingle();
    const { data: p } = await admin.from("profiles").select("github_username").eq("id", body.participant_id).single();
    if (repo?.repo_full_name && p?.github_username) {
      try {
        const octokit = await getInstallationOctokit();
        const [owner, name] = repo.repo_full_name.split("/");
        await octokit.repos.addCollaborator({ owner, repo: name, username: p.github_username, permission: "push" });
        await admin.from("repositories").update({ write_access_granted: true, provision_status: "ready" }).eq("assignment_id", id).eq("participant_id", body.participant_id);
      } catch (e) { console.error(e); }
    }
  } else {
    await admin.from("assignments").update({ deadline_at: body.new_deadline_at, status: body.reopen ? "open" : assignment.status }).eq("id", id);
    if (body.reopen) {
      // restore access for all repos in assignment
      const { data: repos } = await admin.from("repositories").select("id, repo_full_name, participant_id").eq("assignment_id", id);
      const octokit = await getInstallationOctokit();
      for (const r of repos || []) {
        const { data: p } = await admin.from("profiles").select("github_username").eq("id", r.participant_id).single();
        if (!p?.github_username) continue;
        const [owner, name] = r.repo_full_name.split("/");
        try { await octokit.repos.addCollaborator({ owner, repo: name, username: p.github_username, permission: "push" }); } catch {}
        await admin.from("repositories").update({ write_access_granted: true, provision_status: "ready" }).eq("id", r.id);
      }
    }
  }

  await admin.from("deadline_overrides").insert({
    assignment_id: id,
    participant_id: body.participant_id || null,
    previous_deadline_at: assignment.deadline_at,
    new_deadline_at: body.new_deadline_at,
    reason: body.reason,
    created_by: profile.id,
  });
  await admin.from("audit_logs").insert({
    actor_id: profile.id,
    action: "assignment.deadline_override",
    entity_type: "assignment",
    entity_id: id,
    details: body,
  });

  return NextResponse.json({ ok: true });
}
