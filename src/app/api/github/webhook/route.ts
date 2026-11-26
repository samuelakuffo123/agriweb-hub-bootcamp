import { NextResponse } from "next/server";
import { getEnv } from "@/lib/env";
import { verifyGitHubWebhookSignature } from "@/lib/security/webhook";
import { processPushEvent } from "@/lib/submissions/process-push";

export async function POST(request: Request) {
  const env = getEnv();
  const secret = env.GITHUB_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Webhook secret not configured" }, { status: 503 });
  }
  const raw = await request.text();
  const signature = request.headers.get("x-hub-signature-256");
  const valid = verifyGitHubWebhookSignature(raw, signature, secret);
  const deliveryId = request.headers.get("x-github-delivery") || `missing-${Date.now()}`;
  const event = request.headers.get("x-github-event") || "unknown";

  let payload: unknown;
  try { payload = JSON.parse(raw); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }

  const result = await processPushEvent({
    deliveryId,
    event,
    payload: payload as Record<string, unknown>,
    signatureValid: valid,
    receivedAt: new Date(),
  });

  if (!valid) {
    return NextResponse.json({ ok: false, error: "Invalid signature", ...result }, { status: 401 });
  }
  return NextResponse.json({ ok: true, ...result });
}
