import Link from "next/link";

const docs = [
  { href: "/docs/architecture", title: "Architecture", desc: "System design, data flow, and security model." },
  { href: "/docs/deployment", title: "Deployment", desc: "Vercel, Supabase, env vars, cron, and operations." },
  { href: "/docs/github-app", title: "GitHub App setup", desc: "App permissions, webhooks, installation, and templates." },
  { href: "/docs/admin-guide", title: "Admin guide", desc: "Managing boot camps, participants, assignments, and overrides." },
  { href: "/docs/participant-guide", title: "Participant guide", desc: "How to access repos, push work, and understand statuses." },
];

export default function DocsIndex() {
  return (
    <main className="min-h-screen px-6 py-12">
      <div className="mx-auto max-w-4xl">
        <h1 className="text-3xl font-semibold">Documentation</h1>
        <p className="mt-2 text-muted">Setup and operating guides for the Git Boot Camp Platform.</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {docs.map((d) => (
            <Link key={d.href} href={d.href} className="panel p-5 hover:bg-surface2/40">
              <div className="font-medium">{d.title}</div>
              <div className="mt-1 text-sm text-muted">{d.desc}</div>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
