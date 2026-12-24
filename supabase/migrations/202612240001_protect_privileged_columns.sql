-- Protect privileged columns from self-escalation by authenticated users.
--
-- Audit finding (2026-12-24): `profiles` had a table-wide INSERT/UPDATE
-- grant for `authenticated` and a single RLS policy (`id = auth.uid()`),
-- which does NOT restrict columns. Any signed-up user could therefore run,
-- via PostgREST with their own session:
--   PATCH /rest/v1/profiles?id=eq.<own id>  {"role":"admin","plan":"pro",
--                                            "ai_daily_limit":999999}
-- `role = 'admin'` unlocks the AI administration pages and the
-- SECURITY DEFINER `ai_admin_*` SQL functions; `plan`/`ai_daily_limit`
-- are billing/limits data the user must never write.
--
-- Fix: revoke table-wide writes and grant back only the columns the app
-- legitimately writes from the client:
--   insert: id, full_name, avatar_url, onboarding_done
--     (registo upsert {id, full_name, onboarding_done};
--      auth/callback ensure-profile {id, full_name, avatar_url};
--      onboarding upsert {id, onboarding_done})
--   update: full_name, avatar_url, onboarding_done
--     (settings {full_name}; onboarding {onboarding_done})
-- Everything else (plan, role, ai_daily_limit, created_at) keeps its
-- default and stays writable only by service_role / SQL definer functions.
--
-- `subscriptions` had the same shape (self-writable plan/status): no
-- client code writes it (only reads the own row), so writes are revoked
-- entirely; a future payment webhook uses service_role.
--
-- Safe to run repeatedly. Validated on the staging project first;
-- production application requires explicit confirmation.

revoke insert, update, delete, truncate on public.profiles from authenticated, anon;

grant insert (id, full_name, avatar_url, onboarding_done)
  on public.profiles to authenticated;
grant update (full_name, avatar_url, onboarding_done)
  on public.profiles to authenticated;

-- subscriptions may not exist in every environment (e.g. staging).
do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'subscriptions'
  ) then
    revoke insert, update, delete, truncate
      on public.subscriptions from authenticated, anon;
  end if;
end $$;
