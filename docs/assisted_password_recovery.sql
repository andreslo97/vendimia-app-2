create extension if not exists pgcrypto;

create table if not exists public.password_recovery_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  requester_name text not null,
  requester_email text not null,
  requester_phone text,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected', 'completed', 'expired')),
  code_hash text,
  code_expires_at timestamptz,
  attempt_count integer not null default 0 check (attempt_count >= 0),
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  completed_at timestamptz,
  requested_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '24 hours')
);

create index if not exists password_recovery_requests_status_idx
on public.password_recovery_requests (status, requested_at desc);

create index if not exists password_recovery_requests_user_idx
on public.password_recovery_requests (user_id, requested_at desc);

alter table public.password_recovery_requests enable row level security;

revoke all on public.password_recovery_requests from anon;
revoke all on public.password_recovery_requests from authenticated;
grant select on public.password_recovery_requests to authenticated;

drop policy if exists "password_recovery_select_super_admin" on public.password_recovery_requests;
create policy "password_recovery_select_super_admin"
on public.password_recovery_requests
for select
to authenticated
using (
  exists (
    select 1
    from public.profiles
    where profiles.id = auth.uid()
      and profiles.role = 'super_admin'
  )
);

insert into public.notification_master (
  notification_key,
  category,
  name,
  trigger_type,
  audience_type,
  target_role,
  priority,
  title_template,
  body_template,
  route,
  implementation_status,
  is_active
)
values (
  'password_recovery_requested',
  'security',
  'Solicitud de recuperación de contraseña',
  'immediate',
  'role',
  'super_admin',
  'high',
  'Nueva solicitud de contraseña',
  '{full_name} solicitó recuperar su contraseña.',
  '/(tabs)/more/admin/password-recovery',
  'ready',
  true
)
on conflict (notification_key) do update
set
  category = excluded.category,
  name = excluded.name,
  trigger_type = excluded.trigger_type,
  audience_type = excluded.audience_type,
  target_role = excluded.target_role,
  priority = excluded.priority,
  title_template = excluded.title_template,
  body_template = excluded.body_template,
  route = excluded.route,
  implementation_status = excluded.implementation_status,
  is_active = excluded.is_active,
  updated_at = now();
