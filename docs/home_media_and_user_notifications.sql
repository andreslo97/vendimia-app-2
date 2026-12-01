alter table public.home_header
  add column if not exists image_url text;

alter table public.daily_words
  add column if not exists image_url text;

insert into storage.buckets (id, name, public)
values ('home-assets', 'home-assets', true)
on conflict (id) do update set public = true;

drop policy if exists "home_assets_read" on storage.objects;
create policy "home_assets_read" on storage.objects for select
using (bucket_id = 'home-assets');

drop policy if exists "home_assets_super_admin_insert" on storage.objects;
create policy "home_assets_super_admin_insert" on storage.objects for insert to authenticated
with check (
  bucket_id = 'home-assets' and exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.role = 'super_admin'
  )
);

drop policy if exists "home_assets_super_admin_update" on storage.objects;
create policy "home_assets_super_admin_update" on storage.objects for update to authenticated
using (
  bucket_id = 'home-assets' and exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.role = 'super_admin'
  )
);

drop policy if exists "notifications_select_audience" on public.notifications;
create policy "notifications_select_audience" on public.notifications for select to authenticated
using (
  sent_at is not null and (
    target_role is null or exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = notifications.target_role
    )
  )
);
