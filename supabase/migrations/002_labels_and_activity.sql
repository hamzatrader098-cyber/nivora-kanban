-- NIVORA Kanban: Task Labels and Activity Log
-- Adds custom labels per user and activity tracking for tasks

create extension if not exists pgcrypto;

-- Labels table (custom labels per user)
create table if not exists labels (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  color text not null default '#6366f1', -- Default indigo color
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, name)
);

-- Task labels junction table (many-to-many)
create table if not exists task_labels (
  task_id uuid not null references tasks(id) on delete cascade,
  label_id uuid not null references labels(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (task_id, label_id)
);

-- Activity log table
create table if not exists activity_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_id uuid references tasks(id) on delete set null,
  action text not null, -- 'created', 'updated', 'deleted', 'moved', 'label_added', 'label_removed', 'renamed'
  details jsonb not null default '{}', -- Stores old/new values, column changes, label changes, etc.
  created_at timestamptz not null default now()
);

-- Indexes
create index if not exists labels_user_id_idx on labels(user_id);
create index if not exists task_labels_task_id_idx on task_labels(task_id);
create index if not exists task_labels_label_id_idx on task_labels(label_id);
create index if not exists activity_logs_user_id_idx on activity_logs(user_id);
create index if not exists activity_logs_task_id_idx on activity_logs(task_id);
create index if not exists activity_logs_created_at_idx on activity_logs(created_at desc);

-- Row Level Security
alter table labels enable row level security;
alter table task_labels enable row level security;
alter table activity_logs enable row level security;

-- Labels policies (users can only access their own labels)
create policy "labels_select_own" on labels
  for select to authenticated using (user_id = auth.uid());

create policy "labels_insert_own" on labels
  for insert to authenticated with check (user_id = auth.uid());

create policy "labels_update_own" on labels
  for update to authenticated using (user_id = auth.uid());

create policy "labels_delete_own" on labels
  for delete to authenticated using (user_id = auth.uid());

-- Task labels policies (users can only access labels on their own tasks)
create policy "task_labels_select_own" on task_labels
  for select to authenticated using (
    task_id in (
      select id from tasks where column_id in (
        select id from columns where board_id in (select id from boards where user_id = auth.uid())
      )
    )
  );

create policy "task_labels_insert_own" on task_labels
  for insert to authenticated with check (
    task_id in (
      select id from tasks where column_id in (
        select id from columns where board_id in (select id from boards where user_id = auth.uid())
      )
    )
    and label_id in (select id from labels where user_id = auth.uid())
  );

create policy "task_labels_delete_own" on task_labels
  for delete to authenticated using (
    task_id in (
      select id from tasks where column_id in (
        select id from columns where board_id in (select id from boards where user_id = auth.uid())
      )
    )
  );

-- Activity logs policies (users can only access their own activity logs)
create policy "activity_logs_select_own" on activity_logs
  for select to authenticated using (user_id = auth.uid());

create policy "activity_logs_insert_own" on activity_logs
  for insert to authenticated with check (user_id = auth.uid());

-- No update/delete policies for activity_logs - they are immutable audit records

-- Function to log activity (called via RPC for reliability)
create or replace function log_activity(
  p_action text,
  p_task_id uuid default null,
  p_details jsonb default '{}'
)
returns void language plpgsql security definer as $$
begin
  insert into activity_logs (user_id, task_id, action, details)
  values (auth.uid(), p_task_id, p_action, p_details);
end $$;

-- Trigger function for task changes
create or replace function trigger_log_task_activity()
returns trigger language plpgsql security definer as $$
declare
  v_action text;
  v_details jsonb;
  v_old_column_id uuid;
  v_new_column_id uuid;
begin
  -- Determine action and details based on operation
  if (TG_OP = 'INSERT') then
    v_action := 'created';
    v_details := jsonb_build_object(
      'title', NEW.title,
      'priority', NEW.priority,
      'column_id', NEW.column_id
    );
    perform log_activity(v_action, NEW.id, v_details);
    return NEW;
  
  elsif (TG_OP = 'DELETE') then
    v_action := 'deleted';
    v_details := jsonb_build_object(
      'title', OLD.title,
      'priority', OLD.priority,
      'column_id', OLD.column_id
    );
    perform log_activity(v_action, OLD.id, v_details);
    return OLD;
  
  elsif (TG_OP = 'UPDATE') then
    -- Check what changed
    if (OLD.column_id IS DISTINCT FROM NEW.column_id) then
      v_action := 'moved';
      v_details := jsonb_build_object(
        'title', NEW.title,
        'old_column_id', OLD.column_id,
        'new_column_id', NEW.column_id,
        'old_priority', OLD.priority,
        'new_priority', NEW.priority
      );
      perform log_activity(v_action, NEW.id, v_details);
    elsif (OLD.title IS DISTINCT FROM NEW.title 
        or OLD.description IS DISTINCT FROM NEW.description
        or OLD.priority IS DISTINCT FROM NEW.priority) then
      v_action := 'updated';
      v_details := jsonb_build_object(
        'old_title', OLD.title,
        'new_title', NEW.title,
        'old_description', OLD.description,
        'new_description', NEW.description,
        'old_priority', OLD.priority,
        'new_priority', NEW.priority
      );
      perform log_activity(v_action, NEW.id, v_details);
    end if;
    return NEW;
  end if;
  
  return NULL;
end $$;

-- Trigger for task activity logging
drop trigger if exists trigger_task_activity on tasks;
create trigger trigger_task_activity
  after insert or update or delete on tasks
  for each row execute function trigger_log_task_activity();

-- Trigger function for task_labels changes
create or replace function trigger_log_task_label_activity()
returns trigger language plpgsql security definer as $$
declare
  v_action text;
  v_details jsonb;
  v_label_name text;
  v_label_color text;
begin
  -- Get label info
  select name, color into v_label_name, v_label_color
  from labels where id = coalesce(NEW.label_id, OLD.label_id);
  
  if (TG_OP = 'INSERT') then
    v_action := 'label_added';
    v_details := jsonb_build_object(
      'label_id', NEW.label_id,
      'label_name', v_label_name,
      'label_color', v_label_color
    );
    perform log_activity(v_action, NEW.task_id, v_details);
    return NEW;
  
  elsif (TG_OP = 'DELETE') then
    v_action := 'label_removed';
    v_details := jsonb_build_object(
      'label_id', OLD.label_id,
      'label_name', v_label_name,
      'label_color', v_label_color
    );
    perform log_activity(v_action, OLD.task_id, v_details);
    return OLD;
  end if;
  
  return NULL;
end $$;

-- Trigger for task_labels activity logging
drop trigger if exists trigger_task_label_activity on task_labels;
create trigger trigger_task_label_activity
  after insert or delete on task_labels
  for each row execute function trigger_log_task_label_activity();

-- Trigger function for label changes
create or replace function trigger_log_label_activity()
returns trigger language plpgsql security definer as $$
declare
  v_action text;
  v_details jsonb;
begin
  if (TG_OP = 'INSERT') then
    v_action := 'label_created';
    v_details := jsonb_build_object(
      'label_id', NEW.id,
      'label_name', NEW.name,
      'label_color', NEW.color
    );
    perform log_activity(v_action, NULL, v_details);
    return NEW;
  
  elsif (TG_OP = 'DELETE') then
    v_action := 'label_deleted';
    v_details := jsonb_build_object(
      'label_id', OLD.id,
      'label_name', OLD.name,
      'label_color', OLD.color
    );
    perform log_activity(v_action, NULL, v_details);
    return OLD;
  
  elsif (TG_OP = 'UPDATE') then
    v_action := 'label_renamed';
    v_details := jsonb_build_object(
      'label_id', NEW.id,
      'old_name', OLD.name,
      'new_name', NEW.name,
      'old_color', OLD.color,
      'new_color', NEW.color
    );
    perform log_activity(v_action, NULL, v_details);
    return NEW;
  end if;
  
  return NULL;
end $$;

-- Trigger for label activity logging
drop trigger if exists trigger_label_activity on labels;
create trigger trigger_label_activity
  after insert or update or delete on labels
  for each row execute function trigger_log_label_activity();

-- Function to get user's activity logs
create or replace function get_user_activity_logs(p_limit int default 50, p_offset int default 0)
returns setof activity_logs language plpgsql security definer as $$
begin
  return query
  select * from activity_logs
  where user_id = auth.uid()
  order by created_at desc
  limit p_limit offset p_offset;
end $$;

-- Function to get task activity logs
create or replace function get_task_activity_logs(p_task_id uuid, p_limit int default 50)
returns setof activity_logs language plpgsql security definer as $$
begin
  return query
  select * from activity_logs
  where user_id = auth.uid()
    and task_id = p_task_id
  order by created_at desc
  limit p_limit;
end $$;

-- Function to create default labels for new users
create or replace function create_default_labels_for_user()
returns trigger language plpgsql as $$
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

-- Add trigger to create default labels on user signup (in addition to board creation)
drop trigger if exists trigger_create_default_labels on auth.users;
create trigger trigger_create_default_labels
  after insert on auth.users
  for each row execute function create_default_labels_for_user();