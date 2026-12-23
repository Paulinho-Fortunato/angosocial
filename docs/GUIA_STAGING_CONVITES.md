# Convites por link único — staging AngoSocial

## Estado do projecto de staging

O projecto `AngoSocial Staging` (`ydzkehpjmhmagdjosmww`) está activo. Foi criado nele um esquema mínimo sem dados para exercitar a página de equipa: `profiles`, `brands`, `projects`, `team_members`, `posts`, `comments` e `notifications`. O SQL-base está em `supabase/staging/000_invite_test_schema.sql`; não é um dump completo da produção.

A migration `team_invitations_comments_rls` foi aplicada e registada em staging. As policies foram inspeccionadas: já não há SELECT global em `comments`/`team_members`; contagens de comentários, membros e convites estão a zero. Não se alterou a produção.

## Fluxo de convite proposto

- O administrador gera um link de convite sem enviar email. O link vem do Supabase Auth `generateLink(type: invite)` e fica visível uma vez para copiar/partilhar em privado.
- O link é vinculado ao email convidado, de uso único e expira segundo `mailer_otp_exp`. No staging, a configuração observada é 3600 segundos (1 hora).
- Ao abrir o link, Supabase Auth confirma a conta e redirecciona para `/auth/callback`; o trigger de staging consome o convite pendente e associa o membro ao projecto.
- Não é necessário configurar Resend/SMTP para este método. O link é uma credencial bearer: quem o receber pode aceitá-lo. O endpoint não regista o link nos logs.
- Actualmente, email que já tenha uma conta Supabase confirmada não pode gerar um invite-link novo por este fluxo; o endpoint devolve 409. É uma melhoria pendente.

## Auth URL do staging

- Site URL actual: `http://localhost:3000`.
- Redirect URL permitido: `http://localhost:3000/auth/callback`.

Este destino só serve quando a aplicação está mesmo a correr em localhost. Para teste por Vercel Preview, é necessário adicionar a URL exacta desse Preview terminada em `/auth/callback` e executar a app com as variáveis do projecto de staging, nunca as de produção.

## Validação ainda necessária

1. Disponibilizar um preview/local da versão actual da app que use exclusivamente o Supabase staging.
2. Criar uma conta fictícia proprietária e um projecto de teste no staging.
3. Gerar link no painel Equipa, copiá-lo e abri-lo numa sessão/navegador sem autenticação.
4. Confirmar que a conta criada fica ligada ao projecto e papel correctos.
5. Confirmar que o link não pode ser usado uma segunda vez, que expira e que cancelamento impede a atribuição de acesso.
6. Testar que um utilizador externo não consegue ler comentários ou membros do projecto.

Não enviar convites reais de produção nem apontar Vercel Production ao staging durante estes testes.
