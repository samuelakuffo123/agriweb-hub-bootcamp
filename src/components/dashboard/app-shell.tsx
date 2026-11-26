import Link from "next/link";
import { Bell, BookOpen, LayoutDashboard, Settings, Users, GitBranch } from "lucide-react";
import type { Profile } from "@/types/domain";
import { SignOutButton } from "@/components/auth/sign-out-button";

const navByRole = {
  super_admin: [
    { href: "/admin", label: "Overview", icon: LayoutDashboard },
    { href: "/admin/participants", label: "Participants", icon: Users },
    { href: "/admin/assignments", label: "Assignments", icon: BookOpen },
    { href: "/admin/submissions", label: "Submissions", icon: GitBranch },
    { href: "/admin/settings", label: "Settings", icon: Settings },
  ],
  organizer: [
    { href: "/organizer", label: "Overview", icon: LayoutDashboard },
    { href: "/organizer/assignments", label: "Assignments", icon: BookOpen },
    { href: "/organizer/submissions", label: "Submissions", icon: GitBranch },
  ],
  participant: [
    { href: "/participant", label: "Dashboard", icon: LayoutDashboard },
    { href: "/participant/assignments", label: "Assignments", icon: BookOpen },
    { href: "/participant/notifications", label: "Notifications", icon: Bell },
  ],
} as const;

export function AppShell({ profile, children, title }: { profile: Profile; children: React.ReactNode; title: string }) {
  const nav = navByRole[profile.role];
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="border-b lg:border-b-0 lg:border-r bg-surface/60 px-4 py-5">
        <div className="mb-8 px-2">
          <div className="text-sm font-semibold">Git Boot Camp</div>
          <div className="text-xs text-muted">Management Platform</div>
        </div>
        <nav className="space-y-1">
          {nav.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href} className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-muted hover:bg-surface2 hover:text-foreground">
                <Icon className="h-4 w-4" /> {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-8 border-t pt-4 px-2">
          <div className="text-sm font-medium truncate">{profile.full_name}</div>
          <div className="text-xs text-muted truncate">{profile.email}</div>
          <div className="mt-3"><SignOutButton /></div>
        </div>
      </aside>
      <div>
        <header className="flex items-center justify-between border-b px-6 py-4">
          <div>
            <h1 className="text-xl font-semibold">{title}</h1>
            <p className="text-sm text-muted capitalize">{profile.role.replace("_", " ")} workspace</p>
          </div>
        </header>
        <main className="p-6">{children}</main>
      </div>
    </div>
  );
}
