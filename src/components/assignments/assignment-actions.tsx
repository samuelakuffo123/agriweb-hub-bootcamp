"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function AssignmentActions({ assignmentId, status }: { assignmentId: string; status: string }) {
  const [loading, setLoading] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [deadline, setDeadline] = useState("");
  const [reason, setReason] = useState("");
  const router = useRouter();

  async function call(name: string, url: string, body?: Record<string, unknown>) {
    setLoading(name); setMsg(null);
    try {
      const res = await fetch(url, { method: "POST", headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request failed");
      setMsg(`${name} completed.`);
      router.refresh();
    } catch (e: unknown) { setMsg(e instanceof Error ? e.message : "Request failed"); } finally { setLoading(null); }
  }

  return (
    <div className="panel p-4 space-y-3">
      <div className="font-medium">Actions</div>
      <Button className="w-full" disabled={!!loading} onClick={() => call("Publish/provision", `/api/admin/assignments/${assignmentId}/publish`)}>Publish & provision repos</Button>
      <Button variant="secondary" className="w-full" disabled={!!loading} onClick={() => call("Enforce deadline", `/api/admin/assignments/${assignmentId}/enforce-deadline`)}>Enforce deadline now</Button>
      <div className="border-t pt-3 space-y-2">
        <div className="text-sm text-muted">Deadline override / reopen</div>
        <Input type="datetime-local" value={deadline} onChange={e=>setDeadline(e.target.value)} />
        <Input placeholder="Reason for override" value={reason} onChange={e=>setReason(e.target.value)} />
        <Button variant="outline" className="w-full" disabled={!!loading || !deadline || reason.length < 3} onClick={() => call("Override", `/api/admin/assignments/${assignmentId}/override`, { new_deadline_at: new Date(deadline).toISOString(), reason, reopen: status === "closed" || status === "closing" })}>Apply override</Button>
      </div>
      {msg && <div className="text-xs text-muted">{msg}</div>}
    </div>
  );
}
