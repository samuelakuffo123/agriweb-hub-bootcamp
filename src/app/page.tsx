import Link from "next/link";
import { ArrowRight, GitBranch, ShieldCheck, Timer, Workflow } from "lucide-react";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto max-w-6xl px-6 py-16">
        <div className="mb-10 inline-flex items-center gap-2 rounded-full border bg-surface px-3 py-1 text-xs text-muted">
          <span className="h-2 w-2 rounded-full bg-accent" /> Production-ready boot camp operations
        </div>
        <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
          <div>
            <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Git Boot Camp Management & Submission Platform</h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-muted">
              Provision private assignment repositories, track GitHub pushes automatically, enforce deadlines server-side, and review grading results from one secure dashboard.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/login" className="inline-flex h-11 items-center gap-2 rounded-md bg-accent px-5 text-sm font-medium text-black hover:bg-accent/90">
                Sign in <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/docs" className="inline-flex h-11 items-center rounded-md border bg-surface px-5 text-sm font-medium hover:bg-surface2">Documentation</Link>
            </div>
          </div>
          <div className="panel p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <Feature icon={GitBranch} title="GitHub-native" desc="Individual private repos, webhook push tracking, and commit history." />
              <Feature icon={Timer} title="Deadline enforcement" desc="Server-side cutoff, automatic locking, and auditable overrides." />
              <Feature icon={Workflow} title="Automated grading" desc="GitHub Actions results tied to exact commit SHAs." />
              <Feature icon={ShieldCheck} title="Secure by default" desc="RLS, role-based access, webhook verification, and audit logs." />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

function Feature({ icon: Icon, title, desc }: { icon: React.ComponentType<{ className?: string }>; title: string; desc: string }) {
  return (
    <div className="rounded-lg border bg-surface2/40 p-4">
      <Icon className="h-5 w-5 text-accent" />
      <div className="mt-3 font-medium">{title}</div>
      <div className="mt-1 text-sm text-muted">{desc}</div>
    </div>
  );
}
