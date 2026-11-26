// Helpers for dispatching grading workflows. Workflows live in participant repos (template) or a central grader.
// For this platform, we record grading results via webhook/callback endpoint; dispatch is best-effort.

import { getInstallationOctokit } from "@/lib/github/app";

export async function dispatchGradingWorkflow(args: {
  owner: string;
  repo: string;
  workflowId: string;
  ref: string;
  inputs?: Record<string, string>;
}) {
  const octokit = await getInstallationOctokit();
  await octokit.actions.createWorkflowDispatch({
    owner: args.owner,
    repo: args.repo,
    workflow_id: args.workflowId,
    ref: args.ref,
    inputs: args.inputs,
  });
}
