-- User sector answers from onboarding ("em que área actuas") so templates
-- can be ranked by relevance per user.
--
-- profiles.business_sector / objective / social_networks are written by
-- the authenticated user themselves (onboarding upsert), so they need
-- column grants like full_name — the 202612240001 hardening revoked
-- table-wide writes. plan/role/ai_daily_limit stay locked.
--
-- Validated on staging first; production requires explicit confirmation.

alter table public.profiles add column if not exists business_sector text;
alter table public.profiles add column if not exists objective text;
alter table public.profiles add column if not exists social_networks text[];

grant insert (business_sector, objective, social_networks)
  on public.profiles to authenticated;
grant update (business_sector, objective, social_networks)
  on public.profiles to authenticated;
