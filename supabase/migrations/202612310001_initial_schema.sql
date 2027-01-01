-- MySpace: user-owned application records and private/public file storage.
create table if not exists public.app_records (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  entity_type text not null,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists app_records_owner_type_idx on public.app_records(owner_id, entity_type);
create index if not exists app_records_data_gin_idx on public.app_records using gin(data);
alter table public.app_records enable row level security;
drop policy if exists "Users can read their own records" on public.app_records;
create policy "Users can read their own records" on public.app_records for select to authenticated using (auth.uid() = owner_id);
drop policy if exists "Users can insert their own records" on public.app_records;
create policy "Users can insert their own records" on public.app_records for insert to authenticated with check (auth.uid() = owner_id);
drop policy if exists "Users can update their own records" on public.app_records;
create policy "Users can update their own records" on public.app_records for update to authenticated using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
drop policy if exists "Users can delete their own records" on public.app_records;
create policy "Users can delete their own records" on public.app_records for delete to authenticated using (auth.uid() = owner_id);

insert into storage.buckets (id, name, public, file_size_limit)
values ('public-files', 'public-files', true, 52428800), ('user-files', 'user-files', false, 52428800)
on conflict (id) do nothing;

drop policy if exists "Users manage files in their own folder" on storage.objects;
create policy "Users manage files in their own folder" on storage.objects for all to authenticated
using (bucket_id = 'user-files' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'user-files' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "Users upload public files in their own folder" on storage.objects;
create policy "Users upload public files in their own folder" on storage.objects for insert to authenticated
with check (bucket_id = 'public-files' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "Users update public files in their own folder" on storage.objects;
create policy "Users update public files in their own folder" on storage.objects for update to authenticated
using (bucket_id = 'public-files' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'public-files' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "Users delete public files in their own folder" on storage.objects;
create policy "Users delete public files in their own folder" on storage.objects for delete to authenticated
using (bucket_id = 'public-files' and (storage.foldername(name))[1] = auth.uid()::text);
