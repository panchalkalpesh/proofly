-- Private evidence bucket + owner-only storage policies.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('evidence', 'evidence', false, 5242880, array['image/png','image/jpeg','image/webp','image/gif'])
on conflict (id) do nothing;

-- Objects live at "<project_id>/<random>-<filename>"; only that project's owner may touch them.
create policy "owner uploads evidence" on storage.objects for insert to authenticated
  with check (bucket_id = 'evidence' and exists (
    select 1 from public.projects p
    where p.id::text = (storage.foldername(name))[1] and p.owner_id = auth.uid()));

create policy "owner reads evidence" on storage.objects for select to authenticated
  using (bucket_id = 'evidence' and exists (
    select 1 from public.projects p
    where p.id::text = (storage.foldername(name))[1] and p.owner_id = auth.uid()));

create policy "owner deletes evidence" on storage.objects for delete to authenticated
  using (bucket_id = 'evidence' and exists (
    select 1 from public.projects p
    where p.id::text = (storage.foldername(name))[1] and p.owner_id = auth.uid()));

-- An update may only reference evidence inside its own project's folder.
alter table public.updates add constraint evidence_path_in_project
  check (evidence_path is null or evidence_path like project_id::text || '/%');
