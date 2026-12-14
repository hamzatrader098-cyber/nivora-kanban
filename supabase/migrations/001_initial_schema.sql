-- NIVORA Kanban Schema: Individual private board per user
-- Five renameable columns: To Do, In Progress, Review, Done, Archived
-- Tasks with title, description, and Low/Medium/High priority

create extension if not exists pgcrypto;

-- User profiles table
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Boards table (one private board per user)
create table if not exists boards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null default 'NIVORA Workspace',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id) -- One board per user
);

-- Columns table (per-board)
create table if not exists columns (
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references boards(id) on delete cascade,
  name text not null,
  position int not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(board_id, position)
);

-- Tasks table
create table if not exists tasks (
  id uuid primary key default gen_random_uuid(),
  column_id uuid not null references columns(id) on delete cascade,
  title text not null,
  description text,
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  position int not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Indexes
create index if not exists boards_user_id_idx on boards(user_id);
create index if not exists columns_board_id_idx on columns(board_id);
create index if not exists tasks_column_id_idx on tasks(column_id);

-- Row Level Security
alter table profiles enable row level security;
alter table boards enable row level security;
alter table columns enable row level security;
alter table tasks enable row level security;

-- Profiles policies
create policy "profiles_select_own" on profiles
  for select to authenticated using (id = auth.uid());

create policy "profiles_update_own" on profiles
  for update to authenticated using (id = auth.uid());

create policy "profiles_insert_own" on profiles
  for insert to authenticated with check (id = auth.uid());

-- Boards policies (users can only access their own board)
create policy "boards_select_own" on boards
  for select to authenticated using (user_id = auth.uid());

create policy "boards_insert_own" on boards
  for insert to authenticated with check (user_id = auth.uid());

create policy "boards_update_own" on boards
  for update to authenticated using (user_id = auth.uid());

create policy "boards_delete_own" on boards
  for delete to authenticated using (user_id = auth.uid());

-- Columns policies (users can only access columns in their own board)
create policy "columns_select_own" on columns
  for select to authenticated using (
    board_id in (select id from boards where user_id = auth.uid())
  );

create policy "columns_insert_own" on columns
  for insert to authenticated with check (
    board_id in (select id from boards where user_id = auth.uid())
  );

create policy "columns_update_own" on columns
  for update to authenticated using (
    board_id in (select id from boards where user_id = auth.uid())
  );

create policy "columns_delete_own" on columns
  for delete to authenticated using (
    board_id in (select id from boards where user_id = auth.uid())
  );

-- Tasks policies (users can only access tasks in their own board)
create policy "tasks_select_own" on tasks
  for select to authenticated using (
    column_id in (
      select id from columns where board_id in (select id from boards where user_id = auth.uid())
    )
  );

create policy "tasks_insert_own" on tasks
  for insert to authenticated with check (
    column_id in (
      select id from columns where board_id in (select id from boards where user_id = auth.uid())
    )
  );

create policy "tasks_update_own" on tasks
  for update to authenticated using (
    column_id in (
      select id from columns where board_id in (select id from boards where user_id = auth.uid())
    )
  );

create policy "tasks_delete_own" on tasks
  for delete to authenticated using (
    column_id in (
      select id from columns where board_id in (select id from boards where user_id = auth.uid())
    )
  );

-- Function to create default board and columns for new users
create or replace function create_default_board_for_user()
returns trigger language plpgsql as $$
declare
  new_board_id uuid;
begin
  -- Create the board
  insert into boards (user_id, name)
  values (new.id, 'NIVORA Workspace')
  returning id into new_board_id;

  -- Create the 5 default columns
  insert into columns (board_id, name, position) values
    (new_board_id, 'To Do', 0),
    (new_board_id, 'In Progress', 1),
    (new_board_id, 'Review', 2),
    (new_board_id, 'Done', 3),
    (new_board_id, 'Archived', 4);

  return new;
end $$;

-- Trigger to create default board on user signup
create trigger trigger_create_default_board
  after insert on auth.users
  for each row execute function create_default_board_for_user();

-- Function for batch updating task positions (prevents race conditions)
create or replace function update_task_positions(tasks jsonb)
returns void language plpgsql as $$
declare
  task record;
begin
  for task in select * from jsonb_to_recordset(tasks) as x(id uuid, column_id uuid, position int)
  loop
    update tasks set column_id = task.column_id, position = task.position, updated_at = now() where id = task.id;
  end loop;
end $$;