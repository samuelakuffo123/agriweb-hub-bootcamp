"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Bootcamp = { id: string; name: string };

export function AssignmentForm({ bootcamps }: { bootcamps: Bootcamp[] }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    bootcamp_id: bootcamps[0]?.id || "",
    title: "",
    description: "",
    instructions: "",
    learning_objectives: "",
    category: "git",
    difficulty: "beginner",
    starts_at: "",
    deadline_at: "",
    max_score: 100,
    template_repo: "",
    required_files: "README.md",
    status: "draft",
  });

  function set<K extends keyof typeof form>(k: K, v: (typeof form)[K]) { setForm((f) => ({ ...f, [k]: v })); }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError(null);
    try {
      const payload = {
        ...form,
        learning_objectives: form.learning_objectives.split("\n").map(s => s.trim()).filter(Boolean),
        required_files: form.required_files.split("\n").map(s => s.trim()).filter(Boolean),
        max_score: Number(form.max_score),
        grading_criteria: {},
        test_config: {},
      };
      const res = await fetch("/api/admin/assignments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create assignment");
      router.push(`/admin/assignments/${data.id}`);
      router.refresh();
    } catch (err: unknown) { setError(err instanceof Error ? err.message : "Failed to create assignment"); } finally { setLoading(false); }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Boot camp"><select className="h-10 w-full rounded-md border bg-surface2 px-3 text-sm" value={form.bootcamp_id} onChange={e=>set("bootcamp_id",e.target.value)} required>{bootcamps.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></Field>
        <Field label="Title"><Input value={form.title} onChange={e=>set("title",e.target.value)} required /></Field>
        <Field label="Category"><Input value={form.category} onChange={e=>set("category",e.target.value)} /></Field>
        <Field label="Difficulty"><select className="h-10 w-full rounded-md border bg-surface2 px-3 text-sm" value={form.difficulty} onChange={e=>set("difficulty",e.target.value)}><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></select></Field>
        <Field label="Starts at"><Input type="datetime-local" value={form.starts_at} onChange={e=>set("starts_at",e.target.value)} required /></Field>
        <Field label="Deadline"><Input type="datetime-local" value={form.deadline_at} onChange={e=>set("deadline_at",e.target.value)} required /></Field>
        <Field label="Max score"><Input type="number" value={form.max_score} onChange={e=>set("max_score",Number(e.target.value))} min={0} /></Field>
        <Field label="Template repo (owner/name)"><Input value={form.template_repo} onChange={e=>set("template_repo",e.target.value)} placeholder="org/assignment-template" required /></Field>
      </div>
      <Field label="Description"><textarea className="min-h-24 w-full rounded-md border bg-surface2 px-3 py-2 text-sm" value={form.description} onChange={e=>set("description",e.target.value)} /></Field>
      <Field label="Instructions"><textarea className="min-h-32 w-full rounded-md border bg-surface2 px-3 py-2 text-sm" value={form.instructions} onChange={e=>set("instructions",e.target.value)} /></Field>
      <Field label="Learning objectives (one per line)"><textarea className="min-h-24 w-full rounded-md border bg-surface2 px-3 py-2 text-sm" value={form.learning_objectives} onChange={e=>set("learning_objectives",e.target.value)} /></Field>
      <Field label="Required files (one per line)"><textarea className="min-h-20 w-full rounded-md border bg-surface2 px-3 py-2 text-sm" value={form.required_files} onChange={e=>set("required_files",e.target.value)} /></Field>
      {error && <div className="text-sm text-danger">{error}</div>}
      <Button type="submit" disabled={loading}>{loading ? "Creating..." : "Create assignment"}</Button>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><div className="mb-1 text-sm text-muted">{label}</div>{children}</label>;
}
