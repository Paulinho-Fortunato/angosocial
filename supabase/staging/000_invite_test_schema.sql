-- Minimal, data-free baseline created only in AngoSocial Staging
-- (ydzkehpjmhmagdjosmww) to exercise the team-invite migration and UI queries.
-- This is NOT a full production-schema export.
begin;
create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade, full_name text, avatar_url text,
 plan text not null default 'free', onboarding_done boolean not null default false,
 role text not null default 'user', created_at timestamptz not null default now()
);
create table public.brands (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id) on delete cascade,
 name text not null, logo_url text, primary_color text not null default '#4F46E5',
 secondary_color text not null default '#FF6B4A', accent_color text not null default '#172033',
 fonts jsonb not null default '{}'::jsonb, website text, social jsonb not null default '{}'::jsonb,
 rules text, created_at timestamptz not null default now(), sector text, tone text, audience text
);
create table public.projects (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id) on delete cascade,
 brand_id uuid references public.brands(id) on delete set null, name text not null, description text,
 cover_url text, status text not null default 'active', created_at timestamptz not null default now()
);
create table public.team_members (
 id uuid primary key default gen_random_uuid(), project_id uuid not null references public.projects(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade, role text not null default 'editor',
 created_at timestamptz not null default now()
);
create table public.posts (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id) on delete cascade,
 project_id uuid references public.projects(id) on delete set null, brand_id uuid references public.brands(id) on delete set null,
 title text, status text not null default 'rascunho', updated_at timestamptz not null default now(),
 created_at timestamptz not null default now(), canvas jsonb not null default '{}'::jsonb, review_comment text,
 format text, width integer, height integer, pages jsonb, caption text, hashtags text, alt_text text,
 first_comment text, link text, scheduled_at timestamptz, thumb_url text
);
create table public.comments (
 id uuid primary key default gen_random_uuid(), post_id uuid not null references public.posts(id) on delete cascade,
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 body text not null, created_at timestamptz not null default now()
);
create table public.notifications (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 title text not null default '', body text not null default '', read_at timestamptz, created_at timestamptz not null default now()
);
create function public.handle_new_user_profile() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
 insert into public.profiles(id, full_name) values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.email));
 return new;
end;
$$;
create trigger on_auth_user_created_profile after insert on auth.users for each row execute function public.handle_new_user_profile();

alter table public.profiles enable row level security;
alter table public.brands enable row level security;
alter table public.projects enable row level security;
alter table public.team_members enable row level security;
alter table public.posts enable row level security;
alter table public.comments enable row level security;
alter table public.notifications enable row level security;
create policy profiles_self on public.profiles for all to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy brands_owner on public.brands for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy projects_owner on public.projects for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy posts_owner on public.posts for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "comments read" on public.comments for select to authenticated using (true);
create policy "comments write" on public.comments for insert to authenticated with check (user_id = auth.uid());
create policy "comments own" on public.comments for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "comments delete" on public.comments for delete to authenticated using (user_id = auth.uid());
create policy "team visible" on public.team_members for select to authenticated using (true);
create policy "team manage" on public.team_members for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy notifications_self on public.notifications for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on public.profiles, public.brands, public.projects, public.team_members, public.posts, public.comments, public.notifications to authenticated;
grant all on public.profiles, public.brands, public.projects, public.team_members, public.posts, public.comments, public.notifications to service_role;
commit;
