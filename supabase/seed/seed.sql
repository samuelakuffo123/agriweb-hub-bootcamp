-- Seed data for local development/testing.
-- Replace UUIDs/emails as needed. Create auth users first, then align profile IDs.

insert into public.bootcamps (id, name, description, github_org)
values ('11111111-1111-1111-1111-111111111111', 'Git Boot Camp 2026', 'Introductory Git and GitHub boot camp', 'your-github-org')
on conflict (id) do nothing;

-- After creating users in Supabase Auth, promote an admin:
-- update public.profiles set role='super_admin', full_name='Admin User' where email='admin@example.com';

-- Example assignment:
-- insert into public.assignments (bootcamp_id,title,description,instructions,learning_objectives,category,difficulty,starts_at,deadline_at,max_score,template_repo,required_files,grading_criteria,test_config,status,created_by)
-- values ('11111111-1111-1111-1111-111111111111','Git Basics','Learn commits','Complete tasks','["commit","branch"]','git','beginner',now(),now()+interval '3 days',100,'your-org/git-basics-template','["README.md"]','{}','{}','draft','<admin-profile-id>');
