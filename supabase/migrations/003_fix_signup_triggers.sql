-- 003_fix_signup_triggers.sql
-- Fixes "Database error saving new user" on signup.
--
-- Root cause: the auth.users triggers insert into public tables, but they ran as
-- the invoker (supabase_auth_admin) with RLS enabled, and the label activity
-- trigger tried to write an activity_logs row with user_id = auth.uid() = NULL.
--
-- Run this whole file once in Supabase → SQL Editor.

-- 1) Board + columns creation must bypass RLS (runs before a session exists)
create or replace function public.create_default_board_for_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  new_board_id uuid;
begin
  insert into boards (user_id, name)
  values (new.id, 'NIVORA Workspace')
  returning id into new_board_id;

  insert into columns (board_id, name, position) values
    (new_board_id, 'To Do', 0),
    (new_board_id, 'In Progress', 1),
    (new_board_id, 'Review', 2),
    (new_board_id, 'Done', 3),
    (new_board_id, 'Archived', 4);

  return new;
end $$;

-- 2) Default labels must bypass RLS as well
create or replace function public.create_default_labels_for_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into labels (user_id, name, color) values
    (new.id, 'Bug', '#ef4444'),
    (new.id, 'Feature', '#22c55e'),
    (new.id, 'Enhancement', '#3b82f6'),
    (new.id, 'Documentation', '#f59e0b'),
    (new.id, 'Urgent', '#f97316')
  on conflict (user_id, name) do nothing;

  return new;
end $$;

-- 3) Never write an activity row without an authenticated user (signup has no session)
create or replace function public.log_activity(
  p_action text,
  p_task_id uuid default null,
  p_details jsonb default '{}'
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    return;
  end if;

  insert into activity_logs (user_id, task_id, action, details)
  values (auth.uid(), p_task_id, p_action, p_details);
end $$;

-- 4) Refresh PostgREST's schema cache
notify pgrst, 'reload schema';
