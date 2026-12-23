# Convites de equipa e RLS

## Fluxo implementado (local)

1. Proprietário/administrador escolhe email, função e um projecto específico.
2. `POST /api/team/invite` valida a sessão, a função e a permissão no projecto; cria convite no servidor e pede ao Supabase Auth que envie o email.
3. O destinatário abre `/auth/callback` e confirma o endereço de email.
4. O trigger da migration associa o utilizador confirmado à equipa. Convites pendentes aparecem na página Equipa.

Não se pode convidar para “todos os projectos” neste fluxo: manter o escopo por projecto torna as permissões explícitas. O endpoint usa `SUPABASE_SECRET_KEY` exclusivamente no servidor; nunca a exponhas em componentes client.

## Antes de activar

- Rever e aplicar `supabase/migrations/202612220001_team_invitations_rls.sql` primeiro numa branch/staging com utilizadores de teste. A migration remove as policies de SELECT global em `comments` e `team_members`.
- Confirmar que o projecto Supabase aceita o callback de produção, por exemplo `https://<dominio-da-app>/auth/callback`, em Auth → URL Configuration → Redirect URLs. O remetente SMTP precisa estar configurado para envio de convites.
- Fazer deploy da aplicação depois da migration. Não enviar convites reais durante testes.
- Testar com duas contas: proprietário/admin convida, email de teste confirma, membro vê apenas comentários/membros do projecto, utilizador externo não vê os dados e não consegue convidar.
- Rever separadamente as policies de `projects` e `posts`: esta alteração não pretende dar a membros permissões de leitura/escrita que essas tabelas ainda não concedam.

A migration não foi aplicada à produção e nenhum convite foi enviado nesta implementação local.
