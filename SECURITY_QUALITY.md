# Processo contínuo de segurança e qualidade

## Execução esperada

1. Em cada PR/push para `main`/`master`, GitHub Actions corre lint, TypeScript, build, smoke tests Playwright, npm audit, Semgrep, Gitleaks e Trivy.
2. Findings e relatórios são artefactos do workflow; rever falsos positivos manualmente, sem suppressions automáticas.
3. Antes de produção, exigir os jobs de segurança/qualidade como checks obrigatórios na protecção do branch. Desactivar o deploy directo a partir de branches sem checks ou configurar o Vercel para só publicar merges aprovados em `main`.
4. Não existe deploy de segurança automático neste workflow: revisão e aprovação humana continuam necessárias.
5. Executar OWASP ZAP Baseline apenas por `workflow_dispatch`, contra staging autorizada. O workflow rejeita o domínio de produção conhecido e não faz testes activos/destrutivos.

## Configuração GitHub necessária

- Guardar `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` como GitHub Actions secrets de um **projecto Supabase de teste/staging**. Não usar a service role key nem credenciais de produção.
- Proteger `main`/`master` com PR obrigatório, revisão humana e os jobs `static-and-dependency-security` e `quality-and-e2e` como required checks.
- Configurar o Vercel para que um deploy de produção só aconteça após merge aprovado e sucesso dos checks; os checks de uma workflow isolada não bloqueiam por si só deploys Vercel iniciados fora do GitHub Actions.
- ZAP: confirmar autorização e URL de staging antes de iniciar o workflow manual.

## Playwright

A suite actual é smoke/read-only: rotas públicas, autenticação sem submeter credenciais, redirects de rotas protegidas e pesquisa de templates em viewport desktop/mobile Chromium. Não testa ainda login bem-sucedido, registo real, escrita/recuperação de dados, uploads, operações no editor, calendário nem isolamento entre duas contas. Estes testes exigem ambiente de staging isolado, utilizadores de teste e fixtures/limpeza controlada; não executar contra dados de produção.

Para executar localmente após build: `npm run test:e2e`. Para Chromium mobile, usa emulação de dispositivo Pixel 7 sobre Chromium, não WebKit.

## Ferramentas e disponibilidade nesta cópia

- Playwright: dependência e Chromium instalados.
- Semgrep, Gitleaks, Trivy, ZAP CLI e Docker: não instalados localmente; execução configurada no GitHub Actions (Semgrep/Gitleaks/Trivy) e workflow manual (ZAP).
- Cloudflare Security Audit Skill: não encontrado em `.agents/skills` nem `.claude/skills`; não foi presumida disponibilidade nem instalado de fonte não verificada.

Ver achados e limitações em `RELATORIO_AUDITORIA_SEGURANCA.md`.
