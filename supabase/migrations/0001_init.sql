-- Git Boot Camp Platform initial schema
create extension if not exists pgcrypto;

do $$ begin
  create type public.user_role as enum ('super_admin', 'organizer', 'participant');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.assignment_status as enum ('draft','scheduled','open','closing','closed','archived');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.submission_status as enum ('not_started','in_progress','submitted','under_review','passed','failed','late','closed');
exception when duplicate_object then null; end $$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  github_username text unique,
  role public.user_role not null default 'participant',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.bootcamps (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  github_org text,
  github_installation_id bigint,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.bootcamp_members (
  id uuid primary key default gen_random_uuid(),
  bootcamp_id uuid not null references public.bootcamps(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  member_role public.user_role not null,
  created_at timestamptz not null default now(),
  unique (bootcamp_id, user_id)
);

create table if not exists public.github_installations (
  id uuid primary key default gen_random_uuid(),
  bootcamp_id uuid not null references public.bootcamps(id) on delete cascade,
  installation_id bigint not null unique,
  github_org text not null,
  app_id bigint,
  installed_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  bootcamp_id uuid not null references public.bootcamps(id) on delete cascade,
  title text not null,
  description text not null default '',
  instructions text not null default '',
  learning_objectives jsonb not null default '[]'::jsonb,
  category text not null default 'general',
  difficulty text not null default 'beginner' check (difficulty in ('beginner','intermediate','advanced')),
  starts_at timestamptz not null,
  deadline_at timestamptz not null,
  max_score integer not null default 100 check (max_score >= 0),
  template_repo text not null,
  required_files jsonb not null default '[]'::jsonb,
  grading_criteria jsonb not null default '{}'::jsonb,
  test_config jsonb not null default '{}'::jsonb,
  status public.assignment_status not null default 'draft',
  created_by uuid not null references public.profiles(id),
  published_at timestamptz,
  closed_at timestamptz,
  lock_verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (deadline_at > starts_at)
);

create table if not exists public.repositories (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  participant_id uuid not null references public.profiles(id) on delete cascade,
  github_repo_id bigint unique,
  repo_name text not null,
  repo_full_name text not null,
  repo_url text not null,
  default_branch text not null default 'main',
  write_access_granted boolean not null default true,
  provision_status text not null default 'pending' check (provision_status in ('pending','provisioning','ready','failed','locked')),
  provision_error text,
  last_provisioned_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (assignment_id, participant_id),
  unique (repo_full_name)
);

create table if not exists public.assignment_participants (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  participant_id uuid not null references public.profiles(id) on delete cascade,
  repository_id uuid references public.repositories(id) on delete set null,
  status public.submission_status not null default 'not_started',
  latest_commit_sha text,
  latest_push_at timestamptz,
  accepted_submission_at timestamptz,
  accepted_commit_sha text,
  score numeric(5,2),
  feedback text,
  extension_deadline_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (assignment_id, participant_id)
);

create table if not exists public.push_events (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid references public.assignments(id) on delete cascade,
  repository_id uuid references public.repositories(id) on delete cascade,
  participant_id uuid references public.profiles(id) on delete cascade,
  delivery_id text not null unique,
  github_event text not null,
  github_event_at timestamptz,
  received_at timestamptz not null default now(),
  ref text,
  branch text,
  before_sha text,
  after_sha text,
  commit_count integer not null default 0,
  pusher_login text,
  payload jsonb not null default '{}'::jsonb,
  signature_valid boolean not null default false,
  accepted_for_submission boolean not null default false,
  rejection_reason text,
  processing_status text not null default 'received' check (processing_status in ('received','processed','ignored','failed','duplicate')),
  created_at timestamptz not null default now()
);

create table if not exists public.commits (
  id uuid primary key default gen_random_uuid(),
  push_event_id uuid references public.push_events(id) on delete cascade,
  repository_id uuid references public.repositories(id) on delete cascade,
  assignment_id uuid references public.assignments(id) on delete cascade,
  participant_id uuid references public.profiles(id) on delete cascade,
  sha text not null,
  message text,
  author_name text,
  author_email text,
  author_login text,
  committed_at timestamptz,
  url text,
  created_at timestamptz not null default now(),
  unique (repository_id, sha)
);

create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  participant_id uuid not null references public.profiles(id) on delete cascade,
  repository_id uuid references public.repositories(id) on delete set null,
  push_event_id uuid references public.push_events(id) on delete set null,
  commit_sha text not null,
  branch text,
  event_at timestamptz,
  received_at timestamptz not null default now(),
  status public.submission_status not null,
  is_late boolean not null default false,
  is_accepted boolean not null default false,
  score numeric(5,2),
  feedback text,
  evaluated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.grading_tests (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  name text not null,
  test_type text not null,
  config jsonb not null default '{}'::jsonb,
  weight numeric(5,2) not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.grading_results (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  participant_id uuid not null references public.profiles(id) on delete cascade,
  repository_id uuid references public.repositories(id) on delete set null,
  submission_id uuid references public.submissions(id) on delete set null,
  commit_sha text not null,
  workflow_run_id bigint,
  workflow_name text,
  status text not null check (status in ('queued','running','passed','failed','error','cancelled')),
  total_tests integer not null default 0,
  passed_tests integer not null default 0,
  failed_tests integer not null default 0,
  score numeric(5,2),
  feedback text,
  raw_output jsonb not null default '{}'::jsonb,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  title text not null,
  body text not null,
  metadata jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.deadline_overrides (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  participant_id uuid references public.profiles(id) on delete cascade,
  previous_deadline_at timestamptz,
  new_deadline_at timestamptz not null,
  reason text not null,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id),
  action text not null,
  entity_type text not null,
  entity_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_bootcamp_members_user on public.bootcamp_members(user_id);
create index if not exists idx_bootcamp_members_bootcamp on public.bootcamp_members(bootcamp_id);
create index if not exists idx_assignments_bootcamp on public.assignments(bootcamp_id);
create index if not exists idx_assignments_status_deadline on public.assignments(status, deadline_at);
create index if not exists idx_repos_assignment on public.repositories(assignment_id);
create index if not exists idx_repos_participant on public.repositories(participant_id);
create index if not exists idx_assignment_participants_assignment on public.assignment_participants(assignment_id);
create index if not exists idx_assignment_participants_participant on public.assignment_participants(participant_id);
create index if not exists idx_push_events_repo_received on public.push_events(repository_id, received_at desc);
create index if not exists idx_submissions_assignment_participant on public.submissions(assignment_id, participant_id, received_at desc);
create index if not exists idx_grading_results_assignment_participant on public.grading_results(assignment_id, participant_id, created_at desc);
create index if not exists idx_notifications_user_read on public.notifications(user_id, read_at, created_at desc);
create index if not exists idx_audit_logs_entity on public.audit_logs(entity_type, entity_id, created_at desc);
