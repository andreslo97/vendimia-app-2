alter table public.profiles
add column if not exists is_active boolean not null default true;

alter table public.profiles
add column if not exists deactivated_at timestamptz;

alter table public.profiles
add column if not exists deactivated_by uuid references auth.users(id) on delete set null;

alter table public.profiles
add column if not exists deactivation_reason text;

create index if not exists profiles_active_idx
on public.profiles (is_active)
where is_active = true;
