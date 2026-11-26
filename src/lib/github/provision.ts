import { getInstallationOctokit } from "@/lib/github/app";
import { createAdminClient } from "@/lib/supabase/admin";

type ProvisionInput = {
  assignmentId: string;
  participantId: string;
  githubUsername: string;
  templateRepo: string; // owner/name
  org: string;
  repoName: string;
};

export function makeRepoName(assignmentSlug: string, githubUsername: string) {
  const safe = (s: string) => s.toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
  return `${safe(assignmentSlug)}-${safe(githubUsername)}`.slice(0, 100);
}

export async function provisionRepository(input: ProvisionInput) {
  const admin = createAdminClient();
  const [templateOwner, templateRepo] = input.templateRepo.split("/");
  if (!templateOwner || !templateRepo) throw new Error("template_repo must be owner/name");

  const existing = await admin
    .from("repositories")
    .select("id, repo_full_name, repo_url, github_repo_id, provision_status")
    .eq("assignment_id", input.assignmentId)
    .eq("participant_id", input.participantId)
    .maybeSingle();
  if (existing.error) throw existing.error;
  if (existing.data?.provision_status === "ready") return existing.data;

  const octokit = await getInstallationOctokit();
  // Idempotency: if repo exists in GitHub, reuse it.
  let repo;
  try {
    const created = await octokit.repos.createUsingTemplate({
      template_owner: templateOwner,
      template_repo: templateRepo,
      owner: input.org,
      name: input.repoName,
      private: true,
      include_all_branches: false,
    });
    repo = created.data;
  } catch (err: unknown) {
    const status = typeof err === "object" && err && "status" in err ? (err as { status?: number }).status : undefined;
    if (status === 422) {
      const got = await octokit.repos.get({ owner: input.org, repo: input.repoName });
      repo = got.data;
    } else {
      throw err;
    }
  }

  // Grant participant write access; ignore if invitation pending / already collaborator.
  try {
    await octokit.repos.addCollaborator({
      owner: input.org,
      repo: input.repoName,
      username: input.githubUsername,
      permission: "push",
    });
  } catch (e) {
    console.error("addCollaborator failed", e);
  }

  const upsert = await admin.from("repositories").upsert({
    assignment_id: input.assignmentId,
    participant_id: input.participantId,
    github_repo_id: repo.id,
    repo_name: repo.name,
    repo_full_name: repo.full_name,
    repo_url: repo.html_url,
    default_branch: repo.default_branch || "main",
    write_access_granted: true,
    provision_status: "ready",
    provision_error: null,
    last_provisioned_at: new Date().toISOString(),
  }, { onConflict: "assignment_id,participant_id" }).select().single();
  if (upsert.error) throw upsert.error;

  await admin.from("assignment_participants").upsert({
    assignment_id: input.assignmentId,
    participant_id: input.participantId,
    repository_id: upsert.data.id,
    status: "not_started",
  }, { onConflict: "assignment_id,participant_id" });

  return upsert.data;
}
