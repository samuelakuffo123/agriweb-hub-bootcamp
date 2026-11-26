import { createAdminClient } from "@/lib/supabase/admin";
import { getEnv } from "@/lib/env";

type PushPayload = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

function extractBranch(ref?: string | null) {
  if (!ref) return null;
  return ref.startsWith("refs/heads/") ? ref.replace("refs/heads/", "") : ref;
}

export async function processPushEvent(args: {
  deliveryId: string;
  event: string;
  payload: PushPayload;
  signatureValid: boolean;
  receivedAt: Date;
}) {
  const admin = createAdminClient();
  const env = getEnv();
  const { deliveryId, event, payload, signatureValid, receivedAt } = args;

  const existing = await admin.from("push_events").select("id, processing_status").eq("delivery_id", deliveryId).maybeSingle();
  if (existing.error) throw existing.error;
  if (existing.data) return { duplicate: true, pushEventId: existing.data.id };

  const repoGithubId = payload?.repository?.id;
  const afterSha = payload?.after;
  const ref = payload?.ref;
  const branch = extractBranch(ref);
  const pusherLogin = payload?.pusher?.name || payload?.sender?.login;
  const commits = Array.isArray(payload?.commits) ? payload.commits : [];
  const githubEventAt = payload?.head_commit?.timestamp ? new Date(payload.head_commit.timestamp).toISOString() : null;

  const { data: repo } = await admin.from("repositories").select("id, assignment_id, participant_id, repo_full_name").eq("github_repo_id", repoGithubId).maybeSingle();

  const baseEvent = {
    delivery_id: deliveryId,
    github_event: event,
    github_event_at: githubEventAt,
    received_at: receivedAt.toISOString(),
    ref,
    branch,
    before_sha: payload?.before || null,
    after_sha: afterSha || null,
    commit_count: commits.length || (afterSha ? 1 : 0),
    pusher_login: pusherLogin || null,
    payload,
    signature_valid: signatureValid,
    processing_status: "received",
    repository_id: repo?.id || null,
    assignment_id: repo?.assignment_id || null,
    participant_id: repo?.participant_id || null,
  };

  const inserted = await admin.from("push_events").insert(baseEvent).select("id").single();
  if (inserted.error) {
    // unique violation means duplicate delivery
    if (inserted.error.code === "23505") return { duplicate: true };
    throw inserted.error;
  }
  const pushEventId = inserted.data.id as string;

  if (!signatureValid) {
    await admin.from("push_events").update({ processing_status: "ignored", rejection_reason: "invalid_signature" }).eq("id", pushEventId);
    return { duplicate: false, ignored: true, reason: "invalid_signature" };
  }
  if (event !== "push") {
    await admin.from("push_events").update({ processing_status: "ignored", rejection_reason: "unsupported_event" }).eq("id", pushEventId);
    return { duplicate: false, ignored: true, reason: "unsupported_event" };
  }
  if (!repo) {
    await admin.from("push_events").update({ processing_status: "ignored", rejection_reason: "unknown_repository" }).eq("id", pushEventId);
    return { duplicate: false, ignored: true, reason: "unknown_repository" };
  }
  // Ignore branch deletions / zero sha
  if (!afterSha || /^0+$/.test(afterSha)) {
    await admin.from("push_events").update({ processing_status: "ignored", rejection_reason: "branch_deleted" }).eq("id", pushEventId);
    return { duplicate: false, ignored: true, reason: "branch_deleted" };
  }

  const { data: assignment } = await admin.from("assignments").select("id, deadline_at, status").eq("id", repo.assignment_id).single();
  if (!assignment) {
    await admin.from("push_events").update({ processing_status: "failed", rejection_reason: "assignment_not_found" }).eq("id", pushEventId);
    return { duplicate: false, ignored: true, reason: "assignment_not_found" };
  }

  const { data: ap } = await admin.from("assignment_participants").select("extension_deadline_at").eq("assignment_id", repo.assignment_id).eq("participant_id", repo.participant_id).maybeSingle();
  const effectiveDeadline = ap?.extension_deadline_at ? new Date(ap.extension_deadline_at) : new Date(assignment.deadline_at);
  const graceMs = (env.DEADLINE_GRACE_SECONDS || 0) * 1000;
  // Accept if received within effective deadline+grace regardless of assignment status, except archived; closed assignment can still accept if individual extension is active.
  const extensionActive = !!ap?.extension_deadline_at && receivedAt.getTime() <= new Date(ap.extension_deadline_at).getTime() + graceMs;
  const withinBaseDeadline = receivedAt.getTime() <= new Date(assignment.deadline_at).getTime() + graceMs;
  const finalAccepted = assignment.status !== "archived" && (withinBaseDeadline || extensionActive);

  // store commits
  if (commits.length) {
    const rows = commits.map((c: any) => ({ // eslint-disable-line @typescript-eslint/no-explicit-any
      push_event_id: pushEventId,
      repository_id: repo.id,
      assignment_id: repo.assignment_id,
      participant_id: repo.participant_id,
      sha: c.id || c.sha,
      message: c.message || null,
      author_name: c.author?.name || null,
      author_email: c.author?.email || null,
      author_login: c.author?.username || null,
      committed_at: c.timestamp ? new Date(c.timestamp).toISOString() : null,
      url: c.url || null,
    })).filter((r: any) => r.sha); // eslint-disable-line @typescript-eslint/no-explicit-any
    if (rows.length) await admin.from("commits").upsert(rows, { onConflict: "repository_id,sha", ignoreDuplicates: true });
  } else if (afterSha) {
    await admin.from("commits").upsert({
      push_event_id: pushEventId, repository_id: repo.id, assignment_id: repo.assignment_id, participant_id: repo.participant_id,
      sha: afterSha, message: payload?.head_commit?.message || null, author_name: payload?.head_commit?.author?.name || null,
      author_email: payload?.head_commit?.author?.email || null, author_login: payload?.head_commit?.author?.username || null,
      committed_at: githubEventAt, url: payload?.head_commit?.url || null,
    }, { onConflict: "repository_id,sha", ignoreDuplicates: true });
  }

  const submissionStatus = finalAccepted ? "submitted" : "late";
  await admin.from("submissions").insert({
    assignment_id: repo.assignment_id,
    participant_id: repo.participant_id,
    repository_id: repo.id,
    push_event_id: pushEventId,
    commit_sha: afterSha,
    branch,
    event_at: githubEventAt,
    received_at: receivedAt.toISOString(),
    status: submissionStatus,
    is_late: !finalAccepted,
    is_accepted: finalAccepted,
  });

  const apPatch: Record<string, unknown> = {
    assignment_id: repo.assignment_id,
    participant_id: repo.participant_id,
    repository_id: repo.id,
    latest_commit_sha: afterSha,
    latest_push_at: receivedAt.toISOString(),
    status: finalAccepted ? "submitted" : "late",
  };
  if (finalAccepted) {
    apPatch.accepted_submission_at = receivedAt.toISOString();
    apPatch.accepted_commit_sha = afterSha;
  }
  await admin.from("assignment_participants").upsert(apPatch, { onConflict: "assignment_id,participant_id" });

  await admin.from("push_events").update({
    processing_status: "processed",
    accepted_for_submission: finalAccepted,
    rejection_reason: finalAccepted ? null : "after_deadline",
  }).eq("id", pushEventId);

  await admin.from("notifications").insert({
    user_id: repo.participant_id,
    type: finalAccepted ? "submission.accepted" : "submission.late",
    title: finalAccepted ? "Submission accepted" : "Late push detected",
    body: finalAccepted
      ? `Your push ${afterSha.slice(0, 7)} to ${repo.repo_full_name} was accepted.`
      : `Your push ${afterSha.slice(0, 7)} to ${repo.repo_full_name} was received after the deadline and was not accepted for grading.`,
    metadata: { assignment_id: repo.assignment_id, repository_id: repo.id, commit_sha: afterSha, delivery_id: deliveryId },
  });

  await admin.from("audit_logs").insert({
    action: finalAccepted ? "submission.accepted" : "submission.rejected_late",
    entity_type: "submission",
    entity_id: pushEventId,
    details: { assignment_id: repo.assignment_id, participant_id: repo.participant_id, commit_sha: afterSha, repo: repo.repo_full_name, received_at: receivedAt.toISOString(), effective_deadline: effectiveDeadline.toISOString() },
  });

  return { duplicate: false, accepted: finalAccepted, pushEventId, assignmentId: repo.assignment_id, participantId: repo.participant_id, commitSha: afterSha, repoFullName: repo.repo_full_name };
}
