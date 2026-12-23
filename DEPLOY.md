# AngoSocial — deploy em produção

## URLs

| Ambiente | URL |
| --- | --- |
| **Produção** | https://angosocial.vercel.app |
| Alias automático | https://angosocial-paulinho-fortunatos-projects-d215100e.vercel.app |
| Preview de desenvolvimento (sandbox) | https://3000-iikx00mi60r4cuxnjf2yv.e2b.app |
| App local | http://localhost:3000 |

## Infra

- **Aplicação**: Next.js 16.5.3 (App Router, Turbopack), React 19.3.1, Tailwind 4.3.3.
- **Vercel**: project `angosocial` (`prj_Xv6K7c54dSaRIg3snDAGGw9wcSYq`), team `team_ZwMzdj3SBrdmUsvEznT1UaCW`, região `iad1`, Node 26.x.
- **Supabase**: project `qioynwnxerzmmouznukv` (eu-west-1). Auth `site_url` = `https://angosocial.vercel.app`.
- **Env vars** (encriptadas na Vercel e em `.env.local`): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`.

## Como este projecto é publicado (sem repositório git)

O conector Vercel não tem passo de upload de ficheiros e só aceita conteúdo inline — inviável para um bundle com ~400 KB de código. Por isso o código-fonte viaja num tarball servido pelo Storage do Supabase, e a Vercel descarrega-o durante a instalação:

- `installCommand`: `curl -fsSL https://qioynwnxerzmmouznukv.supabase.co/storage/v1/object/public/deploy/src5.tgz -o src.tgz && tar -xzf src.tgz && rm -f src.tgz && npm install`
- `buildCommand`: `next build`
- O deployment contém apenas `DEPLOY.txt`; `src/`, `public/` e os ficheiros de configuração chegam dentro do tarball.

### Voltar a publicar

```bash
cd /home/user/angosocial
tar --exclude=node_modules --exclude=.next --exclude=.env.local --exclude=.git \
    --exclude=.impeccable --exclude=.agents --exclude=.claude --exclude=.codex \
    --exclude=DESIGN.md --exclude=PRODUCT.md --exclude=AGENTS.md --exclude=tsconfig.tsbuildinfo \
    -czf /tmp/src5.tgz src public package.json tsconfig.json next.config.ts \
    eslint.config.mjs next-env.d.ts
# carregar /tmp/src5.tgz para o bucket público "deploy" (nome versionado, ex. src5.tgz),
# actualizar o installCommand do projecto e criar um novo deployment de produção.
```

> **Nota de segurança**: o bucket `deploy` é público, logo o código-fonte é descarregável por qualquer pessoa. Para um projecto real, ligar o repositório Git à Vercel (ou usar `vercel deploy --prebuilt`) e apagar este bucket.

## Decisões e limites conhecidos (v1)

- **Publicação directa no Instagram/Facebook: não incluída.** A v1 exporta PNG/JPG e agenda; a publicação é manual (ver `PRODUCT.md`). Exige app Meta aprovada e tokens de página.
- **Recuperação de palavra-passe**: a app e o fluxo (`/recuperar` → `/redefinir`) estão implementados, mas o SMTP próprio não está configurado — no plano gratuito do Supabase os e-mails de recuperação só chegam a membros da equipa do projecto. Para uso real: configurar SMTP em Authentication → Emails.
- **Registo**: `mailer_autoconfirm = true`, por isso a conta fica activa imediatamente (bom para demonstração, a rever antes de produção real).
- **Carrossel multi-página**: adiado; o template "Carrossel Educativo" existe como conceito de slide único.
- **Títulos de página**: as rotas herdam o título da landing (as páginas `"use client"` não podem exportar `metadata`).

## Verificação feita no deploy

- Build de produção: `next build` exit 0, 23 rotas (17 estáticas, 12 dinâmicas, 1 ISR, `/icon.svg`).
- Anónimo: `/`, `/login`, `/registo`, `/recuperar`, `/redefinir`, `/planos`, `/ajuda`, `/templates` → 200; `/dashboard` → 307 para login.
- Autenticado (cookie de sessão real): `/dashboard`, `/conteudos`, `/templates`, `/marcas`, `/projetos`, `/calendario`, `/previa`, `/equipa`, `/ficheiros`, `/definicoes`, `/criar`, `/onboarding`, `/editor/[id]` → 200 sem markup de erro.
- `/ajuda`: 18 secções `<details>` com âncoras `#qr`, `#formatos`, `#brand-kit`.
- `/templates` anónimo: leitura pública confirmada (12 templates via RLS `owner_id IS NULL`).

## Versão actual (ferramentas de conteúdo e «Criar qualquer coisa»)

- **Toda a lógica em `src/lib/content-tools.ts`** (puro, testável): análise, legendas, redimensionamento, carrosséis, infográficos e estruturas de arranque.
- **Catálogo partilhado** `src/components/tools/ToolCards.tsx` — as mesmas seis ferramentas aparecem em dois sítios: `/criar-qualquer-coisa` (com seletor de publicação; a peça recém-criada fica já seleccionada) e `/ferramentas`.
- **`/ferramentas`** (novo no menu lateral): hub com as seis ferramentas. Escolhe-se a publicação de trabalho e cada cartão abre a ferramenta dentro do editor via `?ferramenta=analisador|legendas|carrossel|infografico|redimensionar|paletas`.
- **Analisador de conteúdo**: contraste WCAG texto/fundo (com detecção do rect que serve de fundo), elementos fora do canvas, margens de segurança (5%), texto pequeno, blocos sobrepostos, densidade por página, molduras vazias, zoom que pixeliza; na legenda: comprimento, chamada à acção, hashtags (3–8) e texto alternativo. Pontuação 0–100, lista por gravidade e **«Corrigir automaticamente»** (repoõe limites e aumenta textos pequenos).
- **Gerador de legendas**: 3 variantes (directa, com história, em lista) a partir de objectivo, tom, praça (Luanda, Benguela, Huambo…), público, oferta, emojis e nº de hashtags; «Usar» aplica legenda + hashtags ao post.
- **Criador de carrosséis**: 2–10 páginas em 4 estruturas (dicas, passo a passo, vendas, apresentação), já com as cores da marca; substitui ou acrescenta páginas.
- **Criador de infográficos**: barras, colunas ou números grandes, até 6 pares rótulo/valor, inseridos como elementos separados e editáveis.
- **Redimensionamento inteligente**: converte posições/tamanhos em percentagem, tipografia pela escala menor (mínimo legível), imagem mantém corte; cria **uma cópia por formato** (quadrado, vertical, story, 4:3, capa, evento) sem tocar no original.
- **`/criar-qualquer-coisa`**: flyer A4 (1240×1754), publicação (1080×1080), currículo A4 com coluna lateral, convite (1080×1350), catálogo de 3 páginas e apresentação 16:9 (1920×1080). Cada opção cria o post com páginas e blocos já montados e abre o editor.
- **Ajuda**: nova categoria «Ferramentas de conteúdo» com 7 artigos; atalhos no dashboard e em `/criar`; nav lateral actualizada.

## Versão anterior (ferramentas de texto, paletas, imagem e projectos em JSON)

- **Ferramentas de texto**: biblioteca de fontes com pré-visualização na própria letra (`fontFamily` em cada opção), peso, itálico, maiúsculas, alinhamento, entrelinha, espaçamento, **sombra** (deslocamento X/Y, desfoque, cor) e **contorno** (espessura, cor, `paint-order: stroke fill`). Renderer e exportador PNG/JPG replicam tudo.
- **Gerador de paletas** (ícone na barra do editor): cor base + 7 harmonias (monocromático, análogo, complementar, tríade, tétrade, pastel, escuro); cada cor em **HEX e RGB** com cópia de um clique; aplicar como fundo, inserir amostras no canvas ou guardar `primary/secondary/accent` na marca activa.
- **Ferramentas de imagem**: filtros prontos (P&B, sépia, quente, frio, contraste alto, suave), seis deslizadores (brilho, contraste, saturação, sépia, P&B, tonalidade), recorte por proporção (1:1, 4:5, 16:9, 3:2), **zoom de enquadramento 100–300%** e ponto focal 3×3, e **remover fundo** por preenchimento a partir das bordas (fundos lisos, orla suavizada, devolve PNG transparente).
- **Projectos em JSON**: cada elemento continua guardado em separado (`posts.canvas` = página 1, `posts.pages` = todas, com `version` para migrações). Nova exportação «Projeto editável (.json)» no menu Descarregar, com páginas, legenda, hashtags, texto alternativo, primeiro comentário, link e estado. PNG/JPG são apenas entrega final.
- **Ajuda**: quatro artigos novos na categoria Editor (efeitos de texto, paletas, cortar/redimensionar/remover fundo, onde ficam guardados os projectos).

## Versão anterior (carrosséis, títulos, marcas)

- **Carrossel multi-página no editor**: barra de páginas com miniaturas, duplicar / criar em branco / reordenar / remover, autoguardado em `posts.pages` (a página 1 continua em `posts.canvas`), exportação do carrossel inteiro numerada (`titulo-01.png`, `titulo-02.png`, …) e navegação por páginas na pré-visualização de feed.
- **Títulos por rota**: andaimes `layout.tsx` por segmento (as páginas são `"use client"` e não podem exportar `metadata`); o template do título vive na raiz (`%s · AngoSocial`).
- **22 templates** em `templates` (12 melhorados + 10 novos, 5 deles carrosséis de 2–4 páginas): duotone, quiz, editorial manuscrita, cartão de perfil, colagem polaroid, anúncio de vídeo, editorial "Quem sou eu", carrossel de vendas, story e capa de reel. Regeneráveis com `node scripts/seed-templates.mjs`; QA visual com `node scripts/preview-templates.mjs`.
- **Marcas com logótipo**: upload SVG/PNG/JPG/WEBP (raster reduzido a 512 px), guardado como data URL em `brands.logo_url` — sem dependências de CORS na exportação. Formulário com kit ao vivo, códigos hex editáveis e cópia com um clique.
- **Cores da marca em todos os templates**: a paleta do editor passa a mostrar primeiro as cores da marca activa (`primary/secondary/accent`), em fundos e em qualquer elemento.
- Fontes dos templates (Bebas Neue, Playfair, Lora, Caveat, Fredoka) carregadas globalmente para as pré-visualizações da galeria.

## AngoSocial AI (Dez 2026)

### O que existe
- `/ai` — painel com 11 tarefas (publicações, legendas, hashtags, carrosséis, ideias, campanhas, reescrever, títulos, calendário editorial, paletas, analisador), histórico pessoal, copiar/regenerar/editar e «Enviar para o editor» (cria rascunho novo; nunca altera projetos existentes).
- `/ai/admin` — utilização total/hoje/mês, por fornecedor, estado, funcionalidade, modelo e utilizador; allowlist de modelos activos e limites. Verificação de `profiles.role = 'admin'` no servidor **e** na função SQL `ai_admin_stats()`.
- Editor → barra lateral → «AngoSocial AI»: inserir texto, substituir o texto selecionado (com confirmação), aplicar legenda, copiar hashtags, aplicar cor de fundo a partir de paleta sugerida.
- Marcas → bloco «Brand Kit inteligente» com sector, tom de voz e público (colunas `brands.sector/tone/audience`).
- `/analytics` — actividade de 14 dias, estados, formatos, marcas, hashtags mais usadas. Sem métricas de rede social inventadas (não há ligação directa a IG/FB).

### Arquitectura
- Edge Function `ai-gateway` (verify_jwt = true) em `{SUPABASE_URL}/functions/v1/ai-gateway`.
  - `{"action":"health"}` → `{enabled, providers:[{id, configured, models}], daily_limit, monthly_limit}`.
  - `{feature, prompt, brandId?}` → `{text, provider, model, latency_ms, generation_id, usado_hoje, fallback_usado}`; erros `sem_fornecedor` (502), `todos_falharam`, `limite_diario` (429).
  - Valida a sessão com `auth.getUser`, lê `ai_settings`, aplica limite diário por utilizador, percorre `provider_order` com fallback, rejeita qualquer modelo OpenRouter que não termine em `:free`, registra tudo em `ai_usage`.
- Tabelas: `ai_usage` (o próprio lê; insert do cliente só com `provider='local'`), `ai_settings` (`id='global'`; leitura autenticada, escrita só service role), `profiles.role` e `profiles.ai_daily_limit`.
- Chaves nos secrets do Supabase (nunca no frontend): `OPENROUTER_API_KEY`, `GEMINI_API_KEY`, `GROQ_API_KEY`.
- Sem chaves configuradas a app **diz que não há IA** e usa o motor local (`src/lib/ai.ts`) — nada é simulado.

### Modelos gratuitos aprovados (`ai_settings.free_models`)
Lista actual (verificada em 2026-12-21 contra `GET https://openrouter.ai/api/v1/models`, preço prompt+completion = 0):
- openrouter (por ordem de tentativa): `nvidia/nemotron-3.5-super-vl:free`, `google/gemma-4-31b-it:free`, `z-ai/glm-5.3:free`, `liquid/lfm-3-1.7b:free`, `openrouter/free`
- gemini: `gemini-2.5-flash`, `gemini-2.0-flash`
- groq (por ordem de tentativa): `openai/gpt-oss-120b`, `qwen/qwen3.8-27b`, `openai/gpt-oss-20b`
- Ordem de fornecedores (`provider_order`): **groq → openrouter → gemini**

Modelos de 2025 como `meta-llama/llama-3.3-70b-instruct:free`, `nvidia/nemotron-3-super-120b-a12b:free` e `openai/gpt-oss-20b:free` **já não existem / não são gratuitos** — dão 404 ou 402. Verificar sempre a lista antes de alterar a allowlist.

### Notas do adaptador OpenRouter (v3 do gateway)
- Pedido com `reasoning: { enabled: false }`: os modelos de raciocínio respondem em ~2 s em vez de gastar 900+ tokens a «pensar».
- Se a API recusar com 400 «Reasoning is mandatory» (ex.: `liquid/lfm-3-1.7b:free`), o adaptador repete o pedido sem esse parâmetro e com `max_tokens: 2000`.
- `content` vazio com `finish_reason: length` → código `truncado` e passa ao modelo seguinte (nunca devolve texto vazio ao cliente).
- Só entram na allowlist ids terminados em `:free` ou `openrouter/free`; qualquer outro dá `modelo_pago_bloqueado`.

### Normalização da saída
- No gateway (v5): `cleanText()` corre sobre a resposta de qualquer fornecedor — remove `**negritos**`, cabeçalhos `###` e converte `*`/`-` de lista em `•` antes de gravar em `ai_usage` e devolver ao cliente.
- No cliente: `cleanAiText()` em `src/lib/ai.ts` faz o mesmo (idempotente) para o painel, o editor e o botão «Copiar», incluindo o histórico antigo.
- O prompt de sistema diz explicitamente que a paleta da marca é referência visual e **não** deve ser escrita no texto (antes o modelo chegava a escrever `#FF6B4A` na copy).

### Estado em produção (2026-12-21)
- Secrets criados: `OPENROUTER_API_KEY` e `GROQ_API_KEY` → `health` devolve `openrouter.configured = true` e `groq.configured = true`; Gemini continua `false`.
- Groq como primário: legendas 3,6 s, campanha 4,3 s, calendário 4,6 s — todas em `openai/gpt-oss-120b` via gateway, registadas em `ai_usage` com estado `ok`. Directo à API Groq: 0,25–0,61 s (o resto é arranque a frio da Edge Function).
- OpenRouter como fallback testado antes: legendas 4,7 s, carrossel 3,5 s, hashtags 1,1 s em `nvidia/nemotron-3.5-super-vl:free`.
- Modelos disponíveis na conta Groq (verificado): `openai/gpt-oss-120b`, `openai/gpt-oss-20b`, `qwen/qwen3.8-27b`, `openai/gpt-oss-safeguard-20b`, `allam-2-7b`, `whisper-large-v3(-turbo)`. Só os três primeiros servem para texto criativo.
- Limites gratuitos: Groq ~30 RPM / 1.000 RPD e 8K TPM por organização; OpenRouter ~50 RPD e 20 RPM sem créditos. O limite da app (40/dia) fica dentro dos dois e o fallback absorve os 429 pontuais.

### Limites
- Global: 40 pedidos/dia, 600/mês (`ai_settings.daily_limit/monthly_limit`), `enabled = true`.
- Por utilizador: `profiles.ai_daily_limit` (opcional).
- Utilizadores comuns não têm política de escrita em `ai_settings` nem acesso à RPC de administração.

### Deploy
- Código: `tar ... -czf /tmp/src7.tgz` → `deploy/src7.tgz` no bucket público → `installCommand` do projeto Vercel a apontar para `src7.tgz`.
- Edge Function: contentor próprio; alterações fazem-se com `create_edge_function`/`update_edge_function`.

## Gestor de Fornecedores IA + ferramentas 9–11 (Dez 2026)

### Base de dados
- `ai_providers` (slug PK, label, adapter, env_key, enabled, ord, models jsonb, notes, updated_at) — registo editável. Leitura para autenticados; escrita só pelas RPCs.
- `competitors` (owner_id default `auth.uid()`, name, channel, handle, sector, reference_url, strengths, weaknesses, post_types text[], notes, last_reviewed) com RLS `owner_id = auth.uid()` para tudo.
- RPCs (todas `security definer`, todas recusam quem não tem `profiles.role='admin'` — testado com utilizador comum: `42501 sem permissao`):
  - `ai_admin_save_providers(payload jsonb)` — faz upsert da lista, apaga os ausentes e **sincroniza** `ai_settings.provider_order` (só activos, por `ord`) e `free_models` (por slug). O gateway continua a ler `ai_settings`, por isso não precisou de alterações.
  - `ai_admin_set_limits(p_daily, p_monthly, p_enabled)`.
  - `ai_admin_providers()` — fornecedores + total/hoje/erros/latência média/último sucesso.

### Interface
- `/ai/admin/fornecedores` — ligar/desligar API, tornar principal (mover para o topo), subir/descer na ordem, editar modelos, remover, adicionar (dos adaptadores existentes), testar ligação (health + geração curta), consumo e limites.
- `/imagem` — remover fundo (preenchimento por cor a partir das bordas, tolerância ajustável), redimensionar (6 presets + medida própria, recorte centrado), melhorar qualidade (×1,5/×2/×3 + nitidez), variações (3 recortes × 3 acabamentos + faixa da marca). Tudo no browser; nada vai para o servidor sem clicar em «Guardar na biblioteca».
- `/concorrentes` — CRUD de concorrentes, comparação com o conteúdo real (formatos, publicadas, agendadas, hashtags), análise local e análise com IA. **Sem scraping**: os dados públicos são registados manualmente.
- `/ideias` — 23 ideias em quatro grupos (temas, formatos, tendências/datas angolanas, perguntas à audiência), «Outras ideias» remistura, «Com IA» pede ao fornecedor activo, selecção → rascunhos.

### Testes desta ronda
- `ai_admin_providers` 200; desactivar gemini removeu-o de `provider_order`/`free_models`; repor voltou a `groq → openrouter → gemini`.
- Utilizador comum: 403 nas três RPCs; `ai_settings.daily_limit` manteve 40.
- `competitors`: criar 201 com `owner_id` automático, ler 200, editar 200, apagar 200.
- Algoritmo de remoção de fundo validado com imagem sintética (200×200, fundo branco + quadrado 80×80): 33.600 px removidos, canto alpha 0, sujeito alpha 255.
- `next build` exit 0; deploy `dpl_E4UxzPPsftdV89yRmxWXsgaBx6id` (payload `src9.tgz`).

---

## Ronda 3 — ferramentas de imagem no editor, redes sociais e 5.º fornecedor

**Deployment:** reenvio de `dpl_E4UxzPPsftdV89yRmxWXsgaBx6id` com `install_command` a apontar para
`deploy/src10.tgz` → `dpl_Eee2dk59JCeMVDZpBtBMZtADrkRk` (READY/PROMOTED, alias `angosocial.vercel.app`).
Pacote: `src10.tgz` (241 525 bytes, 152 entradas).

### 1. Remoção de fundo no browser (100% grátis) — dentro do editor
- `src/lib/bg-remove.ts`: `removeBackground(canvas, { tolerance, maxSide })` corre o modelo **MODNet**
  (`Xenova/modnet`, licença Apache-2.0) via `@huggingface/transformers` 3.8.1, com `dtype` **q4 → fp32**;
  fallback `removeBackgroundColour` (preenchimento por cor a partir das bordas). Devolve `{ dataUrl, engine, ms }`.
- O pacote só é carregado por `import()` dinâmico: o chunk do modelo (851 KB) **não** entra no arranque do
  editor (confirmado no build: o `page.js` do editor não referencia os chunks com `Xenova/modnet`).
- `src/components/editor/ImageTool.tsx` montado no `Editor.tsx` (barra de ferramentas → «Imagem: fundo,
  formatos, nitidez e variações»; atalho `imagem`). Substitui a imagem seleccionada (com confirmação) ou
  insere um elemento novo com a proporção correcta. Inclui recorte para os formatos das redes, nitidez e
  nove variações com a cor da marca.
- A rota `/imagem` passou a usar o mesmo motor (modelo primeiro, cor como reserva) e mostra qual foi usado.

**dtype que não se deve usar:** `q8` devolve máscara vazia no transformers.js 3.8.1 (centro alpha 0). `q4`
(≈5 MB, ~1,5 s a frio), `fp16` e `fp32` estão correctos.

### 2. Edge Function `social-import` (scraping público + Graph API)
`supabase/functions/social-import` (id `e407110b-ca58-49cf-a394-8bda37285b9c`, `verify_jwt: true`).
Acções: `status`, `publico`, `grafo`, `metricas`, `ligar`, `desligar`, `guardar`.

- **`publico`** — lê Open Graph/meta description de um link `instagram.com`/`facebook.com`. O Instagram
  responde 429 e redirecciona para `accounts/login`; o Facebook responde 400. A função devolve
  `bloqueado: true` com a razão exacta em vez de inventar métricas (verificado em produção com
  `instagram.com/angosocial.ao` e `facebook.com/angop`).
- **`grafo`/`metricas`** — Meta Graph API v21.0: seguidores, nº de publicações e os últimos 12 posts com
  gostos e comentários. Precisa do secret **`META_ACCESS_TOKEN`** (app/página) ou de um token guardado em
  `social_accounts`.
- **`ligar`** — valida o token contra a Graph API antes de guardar; o token nunca é devolvido ao cliente.
- **`guardar`** — grava um snapshot em `competitor_snapshots` com `metodo` (`graph`, `meta-tags`, `manual`),
  `bloqueado` e `fetched_at`.

### 3. Segurança de `social_accounts`
A primeira versão deixava `select (access_token)` legível porque o grant de tabela se sobrepõe ao revoke de
coluna. Migration `social_accounts_hide_token_column`: `revoke select` na tabela + `grant select` só das
colunas de metadados, `grant delete`, `revoke insert, update`. Provado: `GET /social_accounts?select=access_token`
→ **403 `42501`**; `?select=id,platform,status` → 200; `POST` directo → 403 (só a Edge Function escreve).

### 4. Painel e páginas
- `/ligacoes` (nova, protegida no middleware): liga contas IG/FB com id + token, lista contas, «Actualizar
  métricas», «Desligar», instruções para obter o id e o token, e leitura de páginas públicas com o
  resultado e os avisos.
- `/concorrentes`: painel «Importar do Instagram / Facebook» (escolher concorrente, ler página, corrigir à
  mão, guardar snapshot). Os snapshots entram no prompt da análise com IA e o concorrente passa a ter handle,
  link e data de revisão actualizados.
- `Definições → Ligações` deixou de ser um interruptor falso em `localStorage`: mostra o estado real de
  `social_accounts` e leva a `/ligacoes`.
- Ajuda: novos artigos `redes-importar` e `ligacoes-redes`; `imagem-ferramentas`, `concorrentes` e
  `ai-fornecedores` reescritos.

### 5. Fornecedores 4 e 5 (Mistral, Cerebras)
- Gateway **v6** (`version: 6` no health): fábrica `openAiCompatible(label, env, url)` — Groq, Mistral e
  Cerebras partilham o mesmo adaptador; `ADAPTERS` indexado por slug e o ciclo de fallback salta fornecedores
  sem adaptador (`adaptador_desconhecido`).
- `ai_providers` ganhou `mistral` (ord 4, `MISTRAL_API_KEY`) e `cerebras` (ord 5, `CEREBRAS_API_KEY`),
  ambos `enabled: true` — ficam inertes enquanto a chave não existir (`nao_configurado`), activam-se no
  momento em que o secret for criado. `ai_settings.provider_order` = `[groq, openrouter, gemini, mistral, cerebras]`.
- `CATALOG` do Gestor de Fornecedores inclui os cinco; `AiProviderId` alargado.

**Provas em produção:** `health` v6 com 5 fornecedores (`groq:on`, `openrouter:on`, `gemini/mistral/cerebras`
sem chave); geração real `groq/openai/gpt-oss-120b` 277 ms; `social-import status` 200; `guardar` 200 e
snapshot legível por RLS; `next build` exit 0 com `ƒ /ligacoes`.

### Secrets a acrescentar quando existirem
| Secret | Para quê |
| --- | --- |
| `GEMINI_API_KEY` | 3.º fornecedor (Gemini free tier) |
| `MISTRAL_API_KEY` | 4.º fornecedor (Mistral «Experiment») |
| `CEREBRAS_API_KEY` | 5.º fornecedor (Cerebras free tier) |
| `META_ACCESS_TOKEN` | leituras oficiais da Graph API em `social-import` |

## Auditoria funcional e ligação Meta por OAuth (actualização 2026-12-21)

### O que foi corrigido nesta etapa
- Removido o acesso de demonstração visível no login e os testemunhos/indicadores fictícios das páginas públicas.
- Retiradas as tabelas de preços não cobradas; `/planos` informa que pagamentos/subscrições não estão activos.
- Corrigidos textos de suporte e de Ligações que anunciavam um email/horário não verificados ou sugeriam que métricas de concorrentes viriam da Graph API.
- Removido o botão de suporte simulado do menu móvel; corrigido o redireccionamento `next` do login para aceitar apenas caminhos internos.
- `/ferramentas` e `/criar-qualquer-coisa` incluídas na lista explícita de rotas protegidas.
- Migrada a convenção Next.js de `middleware.ts` para `proxy.ts`.
- Corrigidos erros de lint que impediam a verificação (hooks em callbacks, efeitos síncronos e acesso a `ref` durante render), além de remover o estado global mutável da paleta do editor.

### OAuth Meta implementado
- Nova Edge Function `meta-oauth` (id `3dfbe60a-f840-4105-92f8-5eb42c931839`, `verify_jwt: false` com validação manual de sessão no endpoint de início). O callback OAuth usa `state` aleatório de utilização única, expiração de 10 minutos e troca de código/token exclusivamente no servidor.
- Migration `meta_oauth_state_tokens`: estados temporários sem acesso de `anon`/`authenticated`, service-role only.
- O callback troca o código por token de longa duração, lista Páginas permitidas e contas Instagram profissionais associadas, e guarda tokens por `owner_id` em `social_accounts`. Nenhum token é devolvido ao browser.
- `social-import` v3 agora consulta tokens apenas das contas do próprio utilizador autenticado. O fluxo de colar token foi removido; endpoints legados `ligar`/`grafo` devolvem 410.
- Graph API actualizada para v27.0. A leitura pública valida o host HTTPS exacto e não segue redireccionamentos externos (mitigação de SSRF).
- UI `/ligacoes` inicia OAuth e deixa claro que a autorização cobre apenas as contas escolhidas pelo utilizador, não métricas privadas dos concorrentes.

### Configuração ainda necessária para autenticar na Meta
1. Em Meta for Developers, configurar OAuth/Facebook Login e adicionar exactamente este URI de redireccionamento: `https://qioynwnxerzmmouznukv.supabase.co/functions/v1/meta-oauth`.
2. Criar secrets no Supabase: `META_APP_ID` e `META_APP_SECRET`. Não guardar estes valores em Vercel client env, no browser ou no repositório.
3. O endpoint fica desactivado na interface enquanto os secrets não existirem. Foi testado com sessão válida e devolve 503 claro quando a configuração ainda falta.
4. A ligação de contas externas requer os acessos que a Meta conceder à app. App Review, Advanced Access e Business Verification são decisões da Meta e não podem ser simulados pelo AngoSocial; a utilização com clientes permanece bloqueada até aprovação.
5. A publicação automática não foi implementada nem é anunciada como disponível.

### Testes executados nesta etapa
- `npx tsc --noEmit`: aprovado.
- `npm run build`: aprovado; 33 páginas/rotas compiladas, incluindo `/ligacoes`.
- `npx eslint src`: 0 erros; 28 avisos preexistentes/de qualidade não bloqueantes.
- Smoke HTTP em produção: públicas `/`, `/login`, `/planos`, `/ajuda`, `/templates` devolvem 200; 22 rotas privadas testadas redireccionam para `/login` com `next` interno.
- Edge Function `meta-oauth`: preflight OPTIONS 200; pedido sem sessão 401; callback sem `state` não liga contas; com sessão válida e secrets ausentes, 503 (com CORS restrito ao domínio da app).
- `social-import`: status 200 com Graph v27.0; tentativa pública ao Instagram devolve bloqueio sem inventar métricas; host malicioso e HTTP local recusados com 400; ligação manual recusada com 410.
- Não foi possível concluir OAuth real nem validar permissões/contas de cliente: faltam credenciais Meta e a app ainda não tem confirmação de App Review. Não foi feito QA visual com browser nesta execução.

**Deployment de produção:** `dpl_2bUznnAao85TF8ZCMtyjdNsTktRY`, READY/PROMOTED, alias `https://angosocial.vercel.app`. Pacote `deploy/src11.tgz` (237 693 bytes), publicado no bucket usado pelo install command do Vercel.
