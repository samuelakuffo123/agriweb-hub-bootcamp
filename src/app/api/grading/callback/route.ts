import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { timingSafeEqualString } from "@/lib/security/webhook";

// Receives grading results from GitHub Actions or trusted grader.
// Auth: Authorization: Bearer $CRON_SECRET (shared secret) for simplicity; in production use GitHub OIDC/JWT verification.
export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!secret || !token || !timingSafeEqualString(token, secret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await request.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });

  const { assignment_id, participant_id, repository_id, submission_id, commit_sha, workflow_run_id, workflow_name, status, total_tests, passed_tests, failed_tests, score, feedback, raw_output } = body;
  if (!assignment_id || !participant_id || !commit_sha || !status) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data, error } = await admin.from("grading_results").insert({
    assignment_id, participant_id, repository_id: repository_id || null, submission_id: submission_id || null,
    commit_sha, workflow_run_id: workflow_run_id || null, workflow_name: workflow_name || null,
    status, total_tests: total_tests ?? 0, passed_tests: passed_tests ?? 0, failed_tests: failed_tests ?? 0,
    score: score ?? null, feedback: feedback || null, raw_output: raw_output || {}, completed_at: new Date().toISOString(),
  }).select("id").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Update assignment_participants with latest grading if accepted commit matches
  if (status === "passed" || status === "failed") {
    await admin.from("assignment_participants").update({
      status: status === "passed" ? "passed" : "failed",
      score: score ?? null,
      feedback: feedback || null,
    }).eq("assignment_id", assignment_id).eq("participant_id", participant_id).eq("accepted_commit_sha", commit_sha);
  }

  await admin.from("notifications").insert({
    user_id: participant_id,
    type: "grading.completed",
    title: "Grading completed",
    body: `Grading ${status} for commit ${String(commit_sha).slice(0, 7)}. Score: ${score ?? "N/A"}.`,
    metadata: { assignment_id, commit_sha, grading_result_id: data.id },
  });

  return NextResponse.json({ ok: true, id: data.id });
}
