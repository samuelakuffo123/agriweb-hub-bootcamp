import { cn } from "@/lib/utils";

const styles: Record<string, string> = {
  default: "bg-surface2 text-foreground border",
  success: "bg-accent/15 text-accent border-accent/30",
  warning: "bg-warning/15 text-warning border-warning/30",
  danger: "bg-danger/15 text-danger border-danger/30",
  muted: "bg-surface2 text-muted border",
};

export function Badge({ children, variant = "default", className }: { children: React.ReactNode; variant?: keyof typeof styles; className?: string }) {
  return <span className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium", styles[variant], className)}>{children}</span>;
}
