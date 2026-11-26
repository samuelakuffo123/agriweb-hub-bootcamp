import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { enforceAssignmentDeadline } from "@/lib/deadlines/enforcement";

export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const profile = await requireRole(["super_admin", "organizer"]);
  const { id } = await params;
  const result = await enforceAssignmentDeadline(id, profile.id);
  return NextResponse.json({ ok: true, result });
}
