import { createAppAuth } from "@octokit/auth-app";
import { Octokit } from "@octokit/rest";
import { getEnv } from "@/lib/env";

function getPrivateKey() {
  const env = getEnv();
  const key = env.GITHUB_APP_PRIVATE_KEY;
  if (!key) throw new Error("GITHUB_APP_PRIVATE_KEY is not configured");
  return key.replace(/\\n/g, "\n");
}

export function getAppOctokit() {
  const env = getEnv();
  if (!env.GITHUB_APP_ID) throw new Error("GITHUB_APP_ID is not configured");
  return new Octokit({
    authStrategy: createAppAuth,
    auth: {
      appId: env.GITHUB_APP_ID,
      privateKey: getPrivateKey(),
    },
  });
}

export async function getInstallationOctokit(installationId?: number | string | null) {
  const env = getEnv();
  const id = installationId ?? env.GITHUB_INSTALLATION_ID;
  if (!env.GITHUB_APP_ID) throw new Error("GITHUB_APP_ID is not configured");
  if (!id) throw new Error("GitHub installation ID is not configured");
  return new Octokit({
    authStrategy: createAppAuth,
    auth: {
      appId: env.GITHUB_APP_ID,
      privateKey: getPrivateKey(),
      installationId: Number(id),
    },
  });
}
