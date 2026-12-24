-- Login directo com Instagram (meta-oauth, fluxo 'instagram'):
-- guarda no estado OAuth qual dos dois fluxos o iniciou
-- ('unified' = Meta Unified Login original; 'instagram' = Instagram
-- Login API em instagram.com, sem Facebook Login/config_id).
-- O callback lê esta coluna para saber como trocar o código.
-- NOTA: aplicar antes de desplegar a versão nova da meta-oauth;
-- estados antigos ficam com o valor por omissão 'unified'.

alter table public.meta_oauth_states
  add column if not exists flow text not null default 'unified';
