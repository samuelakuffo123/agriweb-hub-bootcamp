import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { provisionRepository, makeRepoName } from "@/lib/github/provision";

export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const profile = await requireRole(["super_admin", "organizer"]);
  const { id } = await params;
  const admin = createAdminClient();

  const { data: assignment, error } = await admin.from("assignments").select("*, bootcamp:bootcamps(id, github_org)").eq("id", id).single();
  if (error || !assignment) return NextResponse.json({ error: "Assignment not found" }, { status: 404 });

  // authorize organizer for bootcamp
  if (profile.role === "organizer") {
    const { data: mem } = await admin.from("bootcamp_members").select("id").eq("bootcamp_id", assignment.bootcamp_id).eq("user_id", profile.id).maybeSingle();
    if (!mem) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await admin.from("assignments").update({ status: "open", published_at: new Date().toISOString() }).eq("id", id);

  const org = assignment.bootcamp?.github_org || process.env.GITHUB_ORG;
  if (!org) return NextResponse.json({ error: "GitHub org not configured for bootcamp" }, { status: 400 });

  const { data: members } = await admin
    .from("bootcamp_members")
    .select("user_id, profile:profiles(id, github_username, full_name)")
    .eq("bootcamp_id", assignment.bootcamp_id)
    .eq("member_role", "participant");

  const results: Array<Record<string, unknown>> = [];
  for (const m of members || []) {
    const p = m.profile as unknown as { id: string; github_username: string | null } | null;
    if (!p?.github_username) {
      results.push({ participant_id: m.user_id, status: "skipped", reason: "missing_github_username" });
      continue;
    }
    try {
      const repoName = makeRepoName(assignment.title, p.github_username);
      const repo = await provisionRepository({
        assignmentId: id,
        participantId: p.id,
        githubUsername: p.github_username,
        templateRepo: assignment.template_repo,
        org,
        repoName,
      });
      await admin.from("notifications").insert({
        user_id: p.id,
        type: "repository.created",
        title: "Assignment repository ready",
        body: `Your repository for ${assignment.title} is ready: ${repo.repo_full_name}`,
        metadata: { assignment_id: id, repository_id: repo.id, repo_url: repo.repo_url },
      });
      results.push({ participant_id: p.id, status: "ready", repo: repo.repo_full_name });
    } catch (e: unknown) {
      results.push({ participant_id: m.user_id, status: "failed", error: e instanceof Error ? e.message : String(e) });
    }
  }

  await admin.from("audit_logs").insert({
    actor_id: profile.id,
    action: "assignment.published",
    entity_type: "assignment",
    entity_id: id,
    details: { provisioned: results.filter(r => r.status === "ready").length, failed: results.filter(r => r.status === "failed").length },
  });

  return NextResponse.json({ ok: true, results });
}
