import { NextResponse } from "next/server";
import { enforceDueAssignments } from "@/lib/deadlines/enforcement";
import { timingSafeEqualString } from "@/lib/security/webhook";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!secret || !token || !timingSafeEqualString(token, secret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const results = await enforceDueAssignments();
  return NextResponse.json({ ok: true, enforced: results.length, results });
}
