alter table public.staff_users
  add column if not exists archived_at timestamptz;
