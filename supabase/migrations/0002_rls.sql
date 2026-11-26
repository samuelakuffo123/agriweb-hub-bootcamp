-- RLS policies

alter table public.profiles enable row level security;
alter table public.bootcamps enable row level security;
alter table public.bootcamp_members enable row level security;
alter table public.github_installations enable row level security;
alter table public.assignments enable row level security;
alter table public.repositories enable row level security;
alter table public.assignment_participants enable row level security;
alter table public.push_events enable row level security;
alter table public.commits enable row level security;
alter table public.submissions enable row level security;
alter table public.grading_tests enable row level security;
alter table public.grading_results enable row level security;
alter table public.notifications enable row level security;
alter table public.deadline_overrides enable row level security;
alter table public.audit_logs enable row level security;

create or replace function public.is_super_admin(uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.profiles p where p.id = uid and p.role = 'super_admin' and p.active = true);
$$;

create or replace function public.is_bootcamp_staff(uid uuid, bid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_super_admin(uid)
  or exists(
    select 1 from public.bootcamp_members bm
    where bm.user_id = uid and bm.bootcamp_id = bid and bm.member_role in ('super_admin','organizer')
  );
$$;

create or replace function public.is_bootcamp_member(uid uuid, bid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.bootcamp_members bm where bm.user_id = uid and bm.bootcamp_id = bid);
$$;

-- Profiles
drop policy if exists profiles_self_read on public.profiles;
create policy profiles_self_read on public.profiles for select using (id = auth.uid() or public.is_super_admin(auth.uid()));
drop policy if exists profiles_staff_read on public.profiles;
create policy profiles_staff_read on public.profiles for select using (
  exists (
    select 1 from public.bootcamp_members me
    join public.bootcamp_members them on them.bootcamp_id = me.bootcamp_id
    where me.user_id = auth.uid() and me.member_role in ('super_admin','organizer') and them.user_id = profiles.id
  )
);
drop policy if exists profiles_self_update on public.profiles;
create policy profiles_self_update on public.profiles for update using (id = auth.uid()) with check (id = auth.uid() and role = (select role from public.profiles where id = auth.uid()));
drop policy if exists profiles_admin_manage on public.profiles;
create policy profiles_admin_manage on public.profiles for all using (public.is_super_admin(auth.uid())) with check (public.is_super_admin(auth.uid()));

-- Bootcamps
drop policy if exists bootcamps_member_read on public.bootcamps;
create policy bootcamps_member_read on public.bootcamps for select using (public.is_bootcamp_member(auth.uid(), id) or public.is_super_admin(auth.uid()));
drop policy if exists bootcamps_admin_manage on public.bootcamps;
create policy bootcamps_admin_manage on public.bootcamps for all using (public.is_super_admin(auth.uid())) with check (public.is_super_admin(auth.uid()));

-- Bootcamp members
drop policy if exists bootcamp_members_read on public.bootcamp_members;
create policy bootcamp_members_read on public.bootcamp_members for select using (user_id = auth.uid() or public.is_bootcamp_staff(auth.uid(), bootcamp_id));
drop policy if exists bootcamp_members_admin_manage on public.bootcamp_members;
create policy bootcamp_members_admin_manage on public.bootcamp_members for all using (public.is_super_admin(auth.uid())) with check (public.is_super_admin(auth.uid()));

-- Assignments
drop policy if exists assignments_member_read on public.assignments;
create policy assignments_member_read on public.assignments for select using (public.is_bootcamp_member(auth.uid(), bootcamp_id));
drop policy if exists assignments_staff_manage on public.assignments;
create policy assignments_staff_manage on public.assignments for all using (public.is_bootcamp_staff(auth.uid(), bootcamp_id)) with check (public.is_bootcamp_staff(auth.uid(), bootcamp_id));

-- Repositories
drop policy if exists repositories_staff_read on public.repositories;
create policy repositories_staff_read on public.repositories for select using (
  public.is_bootcamp_staff(auth.uid(), (select a.bootcamp_id from public.assignments a where a.id = assignment_id))
  or participant_id = auth.uid()
);
drop policy if exists repositories_staff_manage on public.repositories;
create policy repositories_staff_manage on public.repositories for all using (
  public.is_bootcamp_staff(auth.uid(), (select a.bootcamp_id from public.assignments a where a.id = assignment_id))
) with check (
  public.is_bootcamp_staff(auth.uid(), (select a.bootcamp_id from public.assignments a where a.id = assignment_id))
);

-- Assignment participants
drop policy if exists assignment_participants_read on public.assignment_participants;
create policy assignment_participants_read on public.assignment_participants for select using (
  participant_id = auth.uid() or public.is_bootcamp_staff(auth.uid(), (select a.bootcamp_id from public.assignments a where a.id = assignment_id))
);
drop policy if exists assignment_participants_staff_manage on public.assignment_participants;
create policy assignment_participants_staff_manage on public.assignment_participants for all using (
  public.is_bootcamp_staff(auth.uid(), (select a.bootcamp_id from public.assignments a where a.id = assignment_id))
) with check (
  public.is_bootcamp_staff(auth.uid(), (select a.bootcamp_id from public.assignments a where a.id = assignment_id))
);

-- Submissions / push events / commits / grading - staff or owner
drop policy if exists submissions_read on public.submissions;
create policy submissions_read on public.submissions for select using (
  participant_id = auth.uid() or public.is_bootcamp_staff(auth.uid(), (select a.bootcamp_id from public.assignments a where a.id = assignment_id))
);
drop policy if exists push_events_read on public.push_events;
create policy push_events_read on public.push_events for select using (
  participant_id = auth.uid() or public.is_bootcamp_staff(auth.uid(), (select a.bootcamp_id from public.assignments a where a.id = assignment_id))
);
drop policy if exists commits_read on public.commits;
create policy commits_read on public.commits for select using (
  participant_id = auth.uid() or public.is_bootcamp_staff(auth.uid(), (select a.bootcamp_id from public.assignments a where a.id = assignment_id))
);
drop policy if exists grading_results_read on public.grading_results;
create policy grading_results_read on public.grading_results for select using (
  participant_id = auth.uid() or public.is_bootcamp_staff(auth.uid(), (select a.bootcamp_id from public.assignments a where a.id = assignment_id))
);

-- Notifications
drop policy if exists notifications_owner on public.notifications;
create policy notifications_owner on public.notifications for select using (user_id = auth.uid());
drop policy if exists notifications_owner_update on public.notifications;
create policy notifications_owner_update on public.notifications for update using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Audit logs / overrides / installations / grading tests: staff/admin read, admin manage as appropriate
drop policy if exists audit_logs_staff_read on public.audit_logs;
create policy audit_logs_staff_read on public.audit_logs for select using (public.is_super_admin(auth.uid()) or exists (
  select 1 from public.bootcamp_members bm where bm.user_id = auth.uid() and bm.member_role in ('super_admin','organizer')
));
drop policy if exists deadline_overrides_staff_read on public.deadline_overrides;
create policy deadline_overrides_staff_read on public.deadline_overrides for select using (
  public.is_bootcamp_staff(auth.uid(), (select a.bootcamp_id from public.assignments a where a.id = assignment_id))
);
drop policy if exists github_installations_admin on public.github_installations;
create policy github_installations_admin on public.github_installations for all using (public.is_super_admin(auth.uid())) with check (public.is_super_admin(auth.uid()));
drop policy if exists grading_tests_staff_read on public.grading_tests;
create policy grading_tests_staff_read on public.grading_tests for select using (
  public.is_bootcamp_staff(auth.uid(), (select a.bootcamp_id from public.assignments a where a.id = assignment_id))
);
drop policy if exists grading_tests_staff_manage on public.grading_tests;
create policy grading_tests_staff_manage on public.grading_tests for all using (
  public.is_bootcamp_staff(auth.uid(), (select a.bootcamp_id from public.assignments a where a.id = assignment_id))
) with check (
  public.is_bootcamp_staff(auth.uid(), (select a.bootcamp_id from public.assignments a where a.id = assignment_id))
);
