import fs from "fs";
import path from "path";
import { notFound } from "next/navigation";

const map: Record<string, string> = {
  architecture: "docs/architecture.md",
  deployment: "docs/deployment.md",
  "github-app": "docs/github-app-setup.md",
  "admin-guide": "docs/admin-guide.md",
  "participant-guide": "docs/participant-guide.md",
};

export default async function DocPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const rel = map[slug];
  if (!rel) notFound();
  const full = path.join(process.cwd(), rel);
  let content = "";
  try { content = fs.readFileSync(full, "utf8"); } catch { notFound(); }
  return (
    <main className="min-h-screen px-6 py-12">
      <article className="mx-auto max-w-4xl panel p-6">
        <pre className="whitespace-pre-wrap text-sm leading-6 text-foreground/90 font-sans">{content}</pre>
      </article>
    </main>
  );
}
