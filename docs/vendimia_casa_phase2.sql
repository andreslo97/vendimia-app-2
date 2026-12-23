-- Vendimia Casa · Fase 2
-- Ejecutar una sola vez en Supabase SQL Editor.

alter table public.church_locations add column if not exists slug text;
alter table public.church_locations add column if not exists short_description text;
alter table public.church_locations add column if not exists hero_image_url text;
alter table public.church_locations add column if not exists phone text;
alter table public.church_locations add column if not exists whatsapp_url text;
alter table public.church_locations add column if not exists email text;
alter table public.church_locations add column if not exists timezone text default 'America/Bogota';
alter table public.church_locations add column if not exists live_url text;
alter table public.church_locations add column if not exists leader_name text;

create unique index if not exists church_locations_slug_unique
on public.church_locations (slug)
where slug is not null;

alter table public.profiles
add column if not exists preferred_location_id bigint
references public.church_locations(id) on delete set null;

alter table public.events
add column if not exists location_id bigint
references public.church_locations(id) on delete set null;

alter table public.church_group_contacts
add column if not exists location_id bigint
references public.church_locations(id) on delete set null;

alter table public.notifications
add column if not exists location_id bigint
references public.church_locations(id) on delete set null;

create index if not exists profiles_preferred_location_idx on public.profiles (preferred_location_id);
create index if not exists events_location_idx on public.events (location_id, event_date);
create index if not exists church_group_contacts_location_idx on public.church_group_contacts (location_id);
create index if not exists notifications_location_idx on public.notifications (location_id, created_at desc);

grant update (preferred_location_id) on public.profiles to authenticated;

drop policy if exists "notifications_select_audience" on public.notifications;
create policy "notifications_select_audience"
on public.notifications for select to authenticated
using (
  sent_at is not null
  and (
    target_role is null
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = notifications.target_role
    )
  )
  and (
    location_id is null
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.preferred_location_id = notifications.location_id
    )
  )
);

-- Valores iniciales sugeridos. Revisa los nombres reales antes de ejecutar cambios manuales adicionales.
update public.church_locations
set timezone = case
  when lower(coalesce(city, '') || ' ' || coalesce(name, '')) like '%tegucigalpa%' then 'America/Tegucigalpa'
  else coalesce(timezone, 'America/Bogota')
end
where timezone is null or timezone = 'America/Bogota';

-- La sede nula significa contenido general para toda la iglesia.
comment on column public.events.location_id is 'Sede específica; null significa todas las sedes.';
comment on column public.notifications.location_id is 'Sede objetivo; null significa audiencia general.';
comment on column public.profiles.preferred_location_id is 'Sede principal elegida por el usuario; null significa todas.';
