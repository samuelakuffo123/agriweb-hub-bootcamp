import { getInstallationOctokit } from "@/lib/github/app";
import { createAdminClient } from "@/lib/supabase/admin";

export type DeadlineResult = { assignmentId: string; lockedRepos: number; failedRepos: number; status: string };

export async function enforceAssignmentDeadline(assignmentId: string, actorId?: string | null): Promise<DeadlineResult> {
  const admin = createAdminClient();
  const { data: assignment, error } = await admin.from("assignments").select("id, bootcamp_id, deadline_at, status").eq("id", assignmentId).single();
  if (error || !assignment) throw error || new Error("Assignment not found");

  await admin.from("assignments").update({ status: "closing" }).eq("id", assignmentId).in("status", ["open", "scheduled", "closing"]);

  const { data: repos, error: repoErr } = await admin
    .from("repositories")
    .select("id, repo_full_name, participant_id, write_access_granted, provision_status")
    .eq("assignment_id", assignmentId)
    .eq("provision_status", "ready");
  if (repoErr) throw repoErr;

  let lockedRepos = 0;
  let failedRepos = 0;
  const octokit = await getInstallationOctokit();

  for (const repo of repos || []) {
    try {
      const [owner, name] = repo.repo_full_name.split("/");
      // Lock by removing outside collaborators' push? For private repos created for user, remove collaborator.
      const { data: profile } = await admin.from("profiles").select("github_username").eq("id", repo.participant_id).single();
      if (profile?.github_username) {
        try {
          await octokit.repos.removeCollaborator({ owner, repo: name, username: profile.github_username });
        } catch (e: unknown) {
          // 404 means already removed - idempotent
          const status = typeof e === "object" && e && "status" in e ? (e as { status?: number }).status : undefined;
          if (status !== 404) throw e;
        }
      }
      await admin.from("repositories").update({ write_access_granted: false, provision_status: "locked" }).eq("id", repo.id);
      await admin.from("assignment_participants").update({ status: "closed" }).eq("assignment_id", assignmentId).eq("participant_id", repo.participant_id).in("status", ["not_started", "in_progress", "submitted", "under_review"]);
      lockedRepos++;
    } catch (e: unknown) {
      console.error("Failed to lock repo", repo.repo_full_name, e);
      const message = e instanceof Error ? e.message : String(e);
      await admin.from("repositories").update({ provision_error: message }).eq("id", repo.id);
      failedRepos++;
    }
  }

  const finalStatus = failedRepos === 0 ? "closed" : "closing";
  const patch: Record<string, unknown> = { status: finalStatus };
  if (failedRepos === 0) {
    patch.closed_at = new Date().toISOString();
    patch.lock_verified_at = new Date().toISOString();
  }
  await admin.from("assignments").update(patch).eq("id", assignmentId);

  await admin.from("audit_logs").insert({
    actor_id: actorId || null,
    action: "assignment.deadline_enforced",
    entity_type: "assignment",
    entity_id: assignmentId,
    details: { lockedRepos, failedRepos, finalStatus, deadline_at: assignment.deadline_at },
  });

  return { assignmentId, lockedRepos, failedRepos, status: finalStatus };
}

export async function enforceDueAssignments(actorId?: string | null) {
  const admin = createAdminClient();
  const now = new Date().toISOString();
  const { data: due, error } = await admin
    .from("assignments")
    .select("id")
    .in("status", ["open", "scheduled", "closing"])
    .lte("deadline_at", now);
  if (error) throw error;
  const results: DeadlineResult[] = [];
  for (const a of due || []) {
    results.push(await enforceAssignmentDeadline(a.id, actorId));
  }
  return results;
}
