import { describe, expect, it } from "vitest";
import crypto from "crypto";
import { verifyGitHubWebhookSignature } from "@/lib/security/webhook";

describe("verifyGitHubWebhookSignature", () => {
  it("accepts valid signature", () => {
    const payload = JSON.stringify({ hello: "world" });
    const secret = "topsecret";
    const sig = "sha256=" + crypto.createHmac("sha256", secret).update(payload).digest("hex");
    expect(verifyGitHubWebhookSignature(payload, sig, secret)).toBe(true);
  });

  it("rejects invalid signature", () => {
    expect(verifyGitHubWebhookSignature("{}", "sha256=bad", "topsecret")).toBe(false);
  });
});
