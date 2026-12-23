# AngoSocial

Aplicação Next.js para criar, editar, organizar e preparar publicações para redes sociais. Produto dirigido a pequenos negócios, criadores e equipas lusófonas, com prioridade à clareza, consistência visual e fluxo rápido de templates → edição → exportação/planeamento.

## Documentação útil

- [`docs/MANUAL_UTILIZADOR_NOVO.md`](docs/MANUAL_UTILIZADOR_NOVO.md) — manual para novos utilizadores.
- [`docs/PROMPT_CONTEXTO_IA.md`](docs/PROMPT_CONTEXTO_IA.md) — prompt de continuidade detalhado para outra IA.
- [`docs/ARQUITETURA_E_ESTADO.md`](docs/ARQUITETURA_E_ESTADO.md) — arquitectura, estado, riscos e próximos passos.
- `PRODUCT.md`, `DESIGN.md`, `AGENTS.md` — visão do produto, direcção visual e regras técnicas locais.
- `SECURITY_QUALITY.md`, `AUDITORIA_FINAL.md`, `RELATORIO_AUDITORIA_SEGURANCA.md` — documentos de segurança/qualidade existentes; validar a actualidade.

## Requisitos e execução

Requer Node.js compatível com a versão Next.js do `package.json` e npm. Instalação e comandos:

```bash
npm ci
npm run dev
```

Scripts disponíveis: `dev`, `build`, `start`, `lint`, `typecheck`, `test:e2e`, `audit:deps`.

A aplicação requer configuração de ambiente Supabase (Auth/Postgres) — ver [`.env.example`](.env.example) para os nomes das variáveis, sem valores reais. Nunca guardar `.env*`, tokens ou credenciais no Git ou publicar em serviços.

## Arquitectura breve

- `src/app`: App Router; páginas públicas e área autenticada `src/app/(app)`.
- `src/components`: shell, UI, editor, canvas e templates. A galeria da homepage (`TemplatesShowcase`) lê os templates activos da tabela `templates`, a mesma fonte da biblioteca — sem cartões estáticos de demonstração.
- `src/lib`: tipos, integração Supabase, exportação, ferramentas e lógica do canvas. Elementos de texto podem ter `verified: true`, que desenha um selo visual junto ao texto no ecrã (`CanvasRenderer`/`IconVerified`) e na exportação PNG/JPG — é apenas decorativo, não é verificação oficial por nenhuma rede social.
- `supabase/migrations`: alterações SQL; inspeccionar e validar antes de aplicar.
- `public`: assets estáticos (inclui `coffee-illustration.svg`, usada no hero da landing).
- `tests`: testes automatizados.

## Publicação e limitações

Produção conhecida: [angosocial.vercel.app](https://angosocial.vercel.app) (branch de produção Vercel: `main`). Confirma sempre o branch/commit e o deployment antes de declarar publicação concluída — ver o estado actualizado em `docs/ARQUITETURA_E_ESTADO.md`.

A publicação directa automática às redes sociais não deve ser prometida sem prova de implementação activa. Não criar convites/e-mails reais sem autorização expressa.
