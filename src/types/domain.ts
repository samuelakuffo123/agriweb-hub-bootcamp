export const ROLES = ["super_admin", "organizer", "participant"] as const;
export type Role = (typeof ROLES)[number];

export const ASSIGNMENT_STATUSES = ["draft", "scheduled", "open", "closing", "closed", "archived"] as const;
export type AssignmentStatus = (typeof ASSIGNMENT_STATUSES)[number];

export const SUBMISSION_STATUSES = [
  "not_started",
  "in_progress",
  "submitted",
  "under_review",
  "passed",
  "failed",
  "late",
  "closed",
] as const;
export type SubmissionStatus = (typeof SUBMISSION_STATUSES)[number];

export type Profile = {
  id: string;
  email: string;
  full_name: string;
  github_username: string | null;
  role: Role;
  active: boolean;
  created_at: string;
  updated_at: string;
};

export type Bootcamp = {
  id: string;
  name: string;
  description: string | null;
  github_org: string | null;
  created_at: string;
};

export type Assignment = {
  id: string;
  bootcamp_id: string;
  title: string;
  description: string;
  instructions: string;
  learning_objectives: string[];
  category: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  starts_at: string;
  deadline_at: string;
  max_score: number;
  template_repo: string;
  required_files: string[];
  grading_criteria: Record<string, unknown>;
  test_config: Record<string, unknown>;
  status: AssignmentStatus;
  created_by: string;
  created_at: string;
  updated_at: string;
};
