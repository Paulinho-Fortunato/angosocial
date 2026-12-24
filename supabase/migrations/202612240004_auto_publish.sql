-- Publicação automática no Instagram (Graph API via Edge Function social-publish).
--
-- 1) Colunas na publicação: URLs públicas das imagens renderizadas
--    (posts.media_urls — o browser renderiza e guarda no bucket
--    `published-media`; a Meta lê as imagens dessas URLs), registo da
--    publicação (published_at / published_media_id) e último erro
--    legível (publish_error) para mostrar no editor/lista.
-- 2) Bucket público `published-media`: leitura pública (a Meta tem de
--    ler as imagens sem credenciais); escrita só do dono na sua pasta
--    (<owner_id>/... usa a coluna owner de storage.objects).
-- 3) Agendamento: pg_cron + pg_net chamam a Edge Function
--    `social-publish` de minuto em minuto com a acção
--    `publicar-agendados`. Os segredos vivem no Vault:
--      vault 'supabase_publishable_key' -> chave pública do projecto
--      vault 'social_cron_secret'        -> mesmo valor do secret
--                                            SOCIAL_CRON_SECRET da função
--    Sem os segredos no Vault, as chamadas falham em 401/503 (inofensivo,
--    fica registado em net._http_response) e os posts agendados ficam
--    à espera de publicação manual.
-- NOTA: o URL da função tem a ref do projecto de PRODUÇÃO escrita; ao
-- aplicar noutro projecto (staging), trocar a ref no comando do cron.

alter table public.posts
  add column if not exists media_urls jsonb,
  add column if not exists published_at timestamptz,
  add column if not exists published_media_id text,
  add column if not exists publish_error text;

create index if not exists posts_agendadas_idx
  on public.posts (scheduled_at) where status = 'agendada';

insert into storage.buckets (id, name, public)
values ('published-media', 'published-media', true)
on conflict (id) do update set public = true;

drop policy if exists "published-media public read" on storage.objects;
create policy "published-media public read" on storage.objects
  for select to public
  using (bucket_id = 'published-media');

drop policy if exists "published-media upload own" on storage.objects;
create policy "published-media upload own" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'published-media' and owner = auth.uid());

drop policy if exists "published-media update own" on storage.objects;
create policy "published-media update own" on storage.objects
  for update to authenticated
  using (bucket_id = 'published-media' and owner = auth.uid())
  with check (bucket_id = 'published-media' and owner = auth.uid());

drop policy if exists "published-media delete own" on storage.objects;
create policy "published-media delete own" on storage.objects
  for delete to authenticated
  using (bucket_id = 'published-media' and owner = auth.uid());

create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'publicar-instagram-agendados',
  '* * * * *',
  $$
  select net.http_post(
    url := 'https://qioynwnxerzmmouznukv.supabase.co/functions/v1/social-publish',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'apikey', coalesce((select decrypted_secret from vault.decrypted_secrets where name = 'supabase_publishable_key'), ''),
      'x-cron-secret', coalesce((select decrypted_secret from vault.decrypted_secrets where name = 'social_cron_secret'), '')
    ),
    body := '{"action":"publicar-agendados"}'::jsonb,
    timeout_milliseconds := 55000
  );
  $$
);
