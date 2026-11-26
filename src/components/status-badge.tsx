import { Badge } from "@/components/ui/badge";
import type { AssignmentStatus, SubmissionStatus } from "@/types/domain";

export function SubmissionStatusBadge({ status }: { status: SubmissionStatus }) {
  const map: Record<SubmissionStatus, { label: string; variant: "default" | "success" | "warning" | "danger" | "muted" }> = {
    not_started: { label: "Not Started", variant: "muted" },
    in_progress: { label: "In Progress", variant: "default" },
    submitted: { label: "Submitted", variant: "success" },
    under_review: { label: "Under Review", variant: "warning" },
    passed: { label: "Passed", variant: "success" },
    failed: { label: "Failed", variant: "danger" },
    late: { label: "Late", variant: "danger" },
    closed: { label: "Closed", variant: "muted" },
  };
  const v = map[status];
  return <Badge variant={v.variant}>{v.label}</Badge>;
}

export function AssignmentStatusBadge({ status }: { status: AssignmentStatus }) {
  const map: Record<AssignmentStatus, { label: string; variant: "default" | "success" | "warning" | "danger" | "muted" }> = {
    draft: { label: "Draft", variant: "muted" },
    scheduled: { label: "Scheduled", variant: "default" },
    open: { label: "Open", variant: "success" },
    closing: { label: "Closing", variant: "warning" },
    closed: { label: "Closed", variant: "danger" },
    archived: { label: "Archived", variant: "muted" },
  };
  const v = map[status];
  return <Badge variant={v.variant}>{v.label}</Badge>;
}
