-- Secure team invitations and scope comments/team membership to project participants.
-- Apply only after reviewing the project membership model in staging.
create table if not exists public.team_invitations (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  project_id uuid not null references public.projects(id) on delete cascade,
  role text not null check (role in ('editor', 'reviewer', 'admin', 'viewer')),
  invited_by uuid not null references auth.users(id) on delete cascade,
  auth_user_id uuid references auth.users(id) on delete set null,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'revoked')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '7 days'),
  accepted_at timestamptz,
  constraint team_invitations_email_normalized check (email = lower(trim(email)))
);
create index if not exists team_invitations_email_pending_idx
  on public.team_invitations (email, status) where status = 'pending';
create unique index if not exists team_invitations_one_pending_per_project_idx
  on public.team_invitations (lower(email), project_id) where status = 'pending';
create index if not exists team_invitations_project_idx on public.team_invitations(project_id);

alter table public.team_invitations enable row level security;
grant select on public.team_invitations to authenticated;
grant all on public.team_invitations to service_role;

-- Helper routines are SECURITY DEFINER to avoid recursive RLS on team_members.
create or replace function public.is_project_participant(p_project_id uuid, p_user_id uuid default auth.uid())
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select p_user_id is not null and (
    exists (select 1 from public.projects p where p.id = p_project_id and p.owner_id = p_user_id)
    or exists (select 1 from public.team_members tm where tm.project_id = p_project_id and tm.user_id = p_user_id)
  );
$$;
create or replace function public.is_project_admin(p_project_id uuid, p_user_id uuid default auth.uid())
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select p_user_id is not null and (
    exists (select 1 from public.projects p where p.id = p_project_id and p.owner_id = p_user_id)
    or exists (select 1 from public.team_members tm where tm.project_id = p_project_id and tm.user_id = p_user_id and tm.role = 'admin')
  );
$$;
create or replace function public.can_view_post_comments(p_post_id uuid, p_user_id uuid default auth.uid())
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select p_user_id is not null and exists (
    select 1 from public.posts p
     where p.id = p_post_id
       and (p.owner_id = p_user_id or public.is_project_participant(p.project_id, p_user_id))
  );
$$;
revoke all on function public.is_project_participant(uuid, uuid) from public;
revoke all on function public.is_project_admin(uuid, uuid) from public;
revoke all on function public.can_view_post_comments(uuid, uuid) from public;
grant execute on function public.is_project_participant(uuid, uuid) to authenticated;
grant execute on function public.is_project_admin(uuid, uuid) to authenticated;
grant execute on function public.can_view_post_comments(uuid, uuid) to authenticated;

-- An invited account becomes a member only after confirming its email.
create or replace function public.accept_pending_team_invitations()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.email_confirmed_at is not null
     and (tg_op = 'INSERT' or old.email_confirmed_at is null)
     and new.email is not null then
    with accepted as (
      update public.team_invitations
         set auth_user_id = new.id, status = 'accepted', accepted_at = now()
       where lower(email) = lower(new.email) and status = 'pending' and expires_at > now()
       returning project_id, role
    )
    insert into public.team_members (project_id, user_id, role)
    select accepted.project_id, new.id, accepted.role from accepted
    where not exists (
      select 1 from public.team_members tm
       where tm.user_id = new.id and tm.project_id is not distinct from accepted.project_id
    );
  end if;
  return new;
end;
$$;
drop trigger if exists accept_pending_team_invitations on auth.users;
create trigger accept_pending_team_invitations
  after insert or update of email_confirmed_at on auth.users
  for each row execute function public.accept_pending_team_invitations();

-- Remove the globally-readable policies confirmed in the audit.
drop policy if exists "comments read" on public.comments;
create policy "comments visible to post participants" on public.comments for select to authenticated
  using (
    user_id = auth.uid()
    or public.can_view_post_comments(comments.post_id, auth.uid())
  );

drop policy if exists "team visible" on public.team_members;
drop policy if exists "team manage" on public.team_members;
create policy "team members visible to project participants" on public.team_members for select to authenticated
  using (
    user_id = auth.uid()
    or (project_id is not null and public.is_project_participant(project_id, auth.uid()))
  );
-- Membership creation/role changes are reserved to the trusted invitation trigger/admin.

create policy "inviter can view own invitations" on public.team_invitations for select to authenticated
  using (invited_by = auth.uid());
create policy "invitees can view their invitations" on public.team_invitations for select to authenticated
  using (lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));
-- Inserts and revocations are performed only by the server-side admin API after ownership checks.

comment on table public.team_invitations is 'Pending Supabase Auth invitations; membership is granted after email confirmation.';
