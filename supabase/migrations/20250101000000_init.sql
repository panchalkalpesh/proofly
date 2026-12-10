-- Proofly initial schema: tables, RLS, and token-gated RPCs for the client portal.
create extension if not exists pgcrypto with schema extensions;

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null,
  client_name text,
  description text,
  status text not null default 'active',
  created_at timestamptz not null default now()
);

create table public.updates (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null,
  body text,
  evidence_path text,
  status text not null default 'pending'
    check (status in ('pending','approved','changes_requested')),
  created_at timestamptz not null default now()
);

create table public.share_links (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.approvals (
  id uuid primary key default gen_random_uuid(),
  update_id uuid not null references public.updates(id) on delete cascade,
  share_link_id uuid not null references public.share_links(id) on delete cascade,
  decision text not null check (decision in ('approved','changes_requested')),
  feedback text,
  created_at timestamptz not null default now()
);

create index on public.updates(project_id, created_at desc);
create index on public.approvals(update_id, created_at desc);

alter table public.projects enable row level security;
alter table public.updates enable row level security;
alter table public.share_links enable row level security;
alter table public.approvals enable row level security;

-- Owner policies
create policy "owner manages projects" on public.projects
  for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create policy "owner manages updates" on public.updates
  for all to authenticated
  using (exists (select 1 from public.projects p where p.id = project_id and p.owner_id = auth.uid()))
  with check (exists (select 1 from public.projects p where p.id = project_id and p.owner_id = auth.uid()));

create policy "owner reads share links" on public.share_links
  for select to authenticated
  using (exists (select 1 from public.projects p where p.id = project_id and p.owner_id = auth.uid()));

create policy "owner reads approvals" on public.approvals
  for select to authenticated
  using (exists (
    select 1 from public.updates u join public.projects p on p.id = u.project_id
    where u.id = update_id and p.owner_id = auth.uid()));

-- Owners can't forge status on their own updates; status changes only via submit_decision.
create or replace function public.guard_update_status() returns trigger
language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    new.status := 'pending';
  elsif new.status is distinct from old.status and current_user in ('authenticated','anon') then
    new.status := old.status;
  end if;
  return new;
end $$;
create trigger updates_guard before insert or update on public.updates
  for each row execute function public.guard_update_status();

-- Create (or rotate) a share link. Returns the raw token ONCE; only its hash is stored.
create or replace function public.create_share_link(p_project_id uuid, p_expires_in interval default null)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare raw text;
begin
  if not exists (select 1 from projects where id = p_project_id and owner_id = auth.uid()) then
    raise exception 'not found';
  end if;
  update share_links set revoked_at = now() where project_id = p_project_id and revoked_at is null;
  raw := encode(gen_random_bytes(32), 'hex');
  insert into share_links(project_id, token_hash, expires_at)
  values (p_project_id, encode(digest(raw, 'sha256'), 'hex'),
          case when p_expires_in is null then null else now() + p_expires_in end);
  return raw;
end $$;

create or replace function public.revoke_share_links(p_project_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from projects where id = p_project_id and owner_id = auth.uid()) then
    raise exception 'not found';
  end if;
  update share_links set revoked_at = now() where project_id = p_project_id and revoked_at is null;
end $$;

-- Resolve a raw token to a valid share link id (null if invalid/expired/revoked).
create or replace function public._link_for_token(p_token text)
returns uuid language sql stable security definer set search_path = public, extensions as $$
  select id from share_links
  where token_hash = encode(digest(coalesce(p_token,''), 'sha256'), 'hex')
    and revoked_at is null and (expires_at is null or expires_at > now())
$$;
revoke all on function public._link_for_token(text) from public, anon, authenticated;

-- Client portal read: returns only permitted fields.
create or replace function public.get_shared_project(p_token text)
returns jsonb language plpgsql stable security definer set search_path = public, extensions as $$
declare lid uuid; pid uuid; result jsonb;
begin
  lid := public._link_for_token(p_token);
  if lid is null then return null; end if;
  select project_id into pid from share_links where id = lid;
  select jsonb_build_object(
    'title', p.title, 'client_name', p.client_name, 'description', p.description,
    'updates', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', u.id, 'title', u.title, 'body', u.body, 'status', u.status,
        'evidence_path', u.evidence_path, 'created_at', u.created_at,
        'latest_feedback', (select a.feedback from approvals a where a.update_id = u.id order by a.created_at desc limit 1)
      ) order by u.created_at desc) from updates u where u.project_id = p.id), '[]'::jsonb))
  into result from projects p where p.id = pid;
  return result;
end $$;

-- Client decision: validates token and that the update belongs to the shared project.
create or replace function public.submit_decision(p_token text, p_update_id uuid, p_decision text, p_feedback text default null)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare lid uuid;
begin
  if p_decision not in ('approved','changes_requested') then raise exception 'invalid decision'; end if;
  if length(coalesce(p_feedback,'')) > 2000 then raise exception 'feedback too long'; end if;
  lid := public._link_for_token(p_token);
  if lid is null then raise exception 'invalid link'; end if;
  if not exists (select 1 from updates u join share_links l on l.project_id = u.project_id
                 where u.id = p_update_id and l.id = lid) then
    raise exception 'invalid update';
  end if;
  insert into approvals(update_id, share_link_id, decision, feedback)
  values (p_update_id, lid, p_decision, nullif(trim(p_feedback), ''));
  update updates set status = p_decision where id = p_update_id;
end $$;

revoke all on function public.create_share_link(uuid, interval), public.revoke_share_links(uuid) from public, anon;
grant execute on function public.create_share_link(uuid, interval), public.revoke_share_links(uuid) to authenticated;
grant execute on function public.get_shared_project(text), public.submit_decision(text, uuid, text, text) to anon, authenticated;
