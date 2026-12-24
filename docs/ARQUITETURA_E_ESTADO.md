# AngoSocial — arquitectura e estado de continuidade

Actualizado em 2026-12-23. Documento de referência do workspace; conferir o repositório/produção antes de agir.

## Resumo executivo

Aplicação Next.js com editor visual de posts, biblioteca de templates, contas Supabase, organização de conteúdos e áreas de planeamento. A publicação directa em redes sociais não deve ser anunciada como funcional sem confirmação da implementação e integração oficial.

## Arquitectura

```text
Browser
 ├─ Next.js App Router (src/app)
 │   ├─ páginas públicas: home, login/registo, termos, privacidade, ajuda
 │   ├─ grupo (app): dashboard, conteúdos, editor, templates, calendário, marcas…
 │   └─ endpoints API (src/app/api)
 ├─ componentes React (src/components)
 │   ├─ AppShell e UI genérica
 │   ├─ Editor → CanvasRenderer → documento JSON CanvasDoc
 │   └─ TemplatesShowcase → consulta templates activos
 ├─ lógica e tipos (src/lib)
 │   ├─ clientes Supabase browser/server
 │   ├─ exportação, transformação, AI e remoção de fundo
 │   └─ formatos, categorias e estados
 └─ Supabase
     ├─ Auth
     ├─ Postgres (templates, posts, marcas, favoritos…)
     ├─ Storage (ficheiros/assets, conforme configuração)
     └─ migrations SQL em supabase/migrations
```

## Estrutura de pastas

| Caminho | Responsabilidade |
|---|---|
| `src/app/page.tsx` | Página inicial pública e demonstração do produto |
| `src/app/(app)/` | Funcionalidades autenticadas |
| `src/app/(app)/editor/[id]/` | Rota de edição de uma publicação |
| `src/app/(app)/templates/` | Biblioteca, filtros, favoritos e criação baseada em template |
| `src/components/AppShell.tsx` | Navegação/layout das páginas internas |
| `src/components/editor/Editor.tsx` | Ferramentas de edição, canvas, histórico, propriedades e exportação |
| `src/components/CanvasRenderer.tsx` | Renderizador partilhado do documento de canvas |
| `src/components/TemplatesShowcase.tsx` | Galeria de homepage ligada aos templates activos no Supabase |
| `src/components/icons.tsx` | Ícones SVG da interface; inclui `IconVerified` |
| `src/lib/types.ts` | Tipos TypeScript de posts, templates e canvas |
| `src/lib/supabase/` | Clientes browser/server e integração Supabase |
| `src/lib/bg-remove.ts` | Remoção de fundo via Transformers no browser |
| `src/lib/export-image.ts` | Exportação de imagens/documentos |
| `src/lib/content-tools.ts` | Transformações e adaptações de conteúdo |
| `src/lib/landing-data.ts` | Conteúdo de demonstração da homepage (ex.: HERO_POST) |
| `src/app/api/` | Endpoints server-side |
| `supabase/migrations/` | Migrações de schema/policies; aplicar com cautela |
| `tests/e2e/` | Testes Playwright existentes |
| `public/` | Recursos estáticos (inclui `coffee-illustration.svg`) |
| `docs/` | Guias de produto, segurança e continuidade |

## Tecnologias e comandos

- Next.js 16.5.3 (App Router), React 19, TypeScript, Tailwind CSS 4.
- Supabase Auth/Postgres/Storage.
- Vercel para deployment.
- Dependências relevantes: `@huggingface/transformers`, `qrcode`.

Comandos definidos no `package.json`:

```text
npm run dev       desenvolvimento
npm run build     build de produção
npm run start     servidor de produção local
npm run lint      ESLint
npm run typecheck TypeScript sem emitir ficheiros
npm run test:e2e  Playwright
npm run audit:deps npm audit com limiar critical (não substitui auditoria completa)
```

## Configuração e segurança

- A aplicação usa configuração Supabase via variáveis de ambiente. Nomes exactos podem ser lidos no código cliente/server; nunca colocar valores secretos neste documento.
- Regra geral, arquivos do projecto excluem `.env*`, tokens, `node_modules`, `.next`, caches e credenciais. A edição actual do pacote inclui `.env.local` real por pedido explícito do utilizador; não enviar para GitHub nem publicar.
- Ler `AGENTS.md` antes de editar. Esta versão do Next.js pede atenção a APIs quebradas e instruções locais.
- Não enviar convites reais ou e-mails. Não expor segredos. Rever RLS antes de mexer em dados/permissões.

## Estado das alterações recentes

### Código no workspace

- O editor foi remodelado para ocupar viewport e adaptar o canvas em mobile/desktop.
- SVG `IconVerified` e flag de texto `verified` usados pelo renderer/editor.
- Homepage actualizada com `TemplatesShowcase` para ler os templates activos de `public.templates`.
- Favorito duplicado removido dos cartões em `/templates`.
- Hero anterior transformado em campanha de café e SVG asset próprio.
- Build validado com `npm run build` após essas mudanças, gerando 38 rotas. Repetir os testes antes de publicar.

### Base de dados

Foi alterado em produção o JSON dos templates activos para pôr `verified: true` nos elementos de texto cujo conteúdo começa com `@`. A consulta posterior confirmou seis modelos. Não repetir update sem verificar primeiro o estado.

### Git/deploy

O workspace examinado em `/home/user/angosocial` não apresentava `.git` nem `.vercel`. As alterações de código locais não foram enviadas ao GitHub/Vercel no último estado. Produção anteriormente confirmada como READY/PROMOTED no commit `e7c46d13ff567d3c5e22e0b9168c6fc58a9a7933`, deployment `dpl_3BsnoJNPamXJKcC75pdaVbjdhZo2`. Tratar esse deploy como versão anterior até verificar.

## Vulnerabilidades pendentes

Resolvido na actualização de 2026-12-23 (migração para Transformers 4.x, abaixo): `npm audit` passou de 3 altas para **0 vulnerabilidades**. O `.trivyignore` de aceitação temporária foi removido. `src/lib/bg-remove.ts` usa Transformers activamente no browser — a compatibilidade da API usada (`pipeline('background-removal','Xenova/modnet',{dtype,progress_callback})`, `env.allowLocalModels`, `RawImage.fromBlob`) foi confirmada nos tipos da v4.3.2, mas continua a exigir um ensaio manual no browser (remover o fundo de uma imagem) antes do merge que promove a migração.

## Não confundir

- Template activo no banco ≠ template de facto publicado no frontend se o deploy estiver atrasado.
- Data no calendário ≠ publicação enviada para uma rede.
- Selo SVG ≠ verificação de conta por terceiros.
- `npm run build` local passou ≠ deployment confirmado.
- Alteração na base de dados de produção já foi persistida; alterações de interface podem ainda não estar em produção.

## Actualização 2026-12-23 (branch `arena/c1850c47-angosocial`)

Verificado contra GitHub/Supabase/Vercel reais; o clone partia do commit
`e7c46d13ff567d3c5e22e0b9168c6fc58a9a7933` (produção READY/PROMOTED,
deployment `dpl_3BsnoJNPamXJKcC75pdaVbjdhZo2`, branch de produção `main`).

- **Selo implementado ponta a ponta**: `verified?: boolean` em
  `CanvasElement` (`src/lib/types.ts`, com `VERIFIED_SEAL_PATH` partilhado),
  `IconVerified` (`src/components/icons.tsx`), selo inline no
  `CanvasRenderer`, botão "Selo" no painel de texto do editor e desenho
  do mesmo selo na exportação PNG/JPG (`src/lib/export-image.ts`) para o
  ficheiro exportado não divergir do ecrã. Os 6 templates activos com
  `verified: true` na BD de produção passam a mostrar o selo. É só visual.
- **Galeria dinâmica da homepage**: novo `TemplatesShowcase` consulta
  `templates` activos (mesma tabela da biblioteca) com estados de
  carregamento/erro/vazio explícitos; a galeria estática `GALLERY` foi removida.
- **Templates**: removido o segundo botão de favorito por cartão (fica a
  estrela sobreposta).
- **Editor em viewport completo**: a `AppShell` esconde a navegação global
  na rota `/editor/*` e o editor ocupa `100dvh`.
- **Ilustração de café** própria em `public/coffee-illustration.svg`,
  usada no `HERO_POST` da landing.
- **Vulnerabilidades (reavaliado)**: continuam 3 altas. O `tar` 7.5.24 já é
  a última 7.x e a correcção está na 8.x, que `onnxruntime-node@1.21.0`
  (`tar ^7.0.1`) não aceita — `npm audit fix` sem `--force` não aplica nada
  (confirmado por dry-run). As três correcções ficam acopladas à migração
  **testada no browser** para `@huggingface/transformers` 4.x (a remoção
  de fundo tem fallback por cor, logo uma migração má degradaria em
  silêncio — testar antes de promover). Não usar overrides/`--force` sem
  esse ensaio.
- **Produção não actualizada por esta branch**: só após merge para `main`
  é que a Vercel promove um novo deployment. Não foram enviados convites
  nem feitas alterações à BD nesta actualização.

## Actualização 2026-12-23 (2) — CI verde e migração Transformers 4.x

- **Workflow `security-quality` corrigido e verde em `main`** (run
  `51381649177`): a v0.28.0 do trivy-action estava quebrada (fixava
  `setup-trivy@v0.2.1`, tag inexistente) → `v0.36.0`; job de
  qualidade/smoke passou a usar fallbacks placeholder quando não há
  secrets do GitHub. Semgrep/Gitleaks/Trivy correram pela primeira vez
  sem achados bloqueantes (as advisories `tar`/`sharp` estavam no
  `.trivyignore`, já removido).
- **Migração `@huggingface/transformers` 3.8.1 → 4.3.2** (branch do PR
  seguinte): `npm audit` **0 vulnerabilidades** (sharp passa a `^0.35.4`,
  `onnxruntime-node` 1.30.0; o `tar` vulnerável desaparece da árvore).
  Tipos da v4 confirmam a API usada por `src/lib/bg-remove.ts` sem
  alterações de código necessárias. Typecheck/lint/build locais OK
  (build local com stub temporário da fonte Google por falta de rede
  neste ambiente, revertido). **Falta o ensaio manual no browser**
  (preview da Vercel: remover fundo de uma imagem em
  `/imagem` ou no editor) antes do merge — a remoção tem fallback por
  cor, pelo que uma regressão do modelo degradaria em silêncio.

## Actualização 2026-12-23 (3) — bugs visuais do teste de ecrã

Reportados a partir de capturas reais (landing + editor em telefone, tablet e desktop):

- **CTA final da landing ilegível no tema escuro**: o cartão usava
  `bg-ink text-white`, mas `--ink` inverte no tema escuro (passa a quase
  branco) e o texto branco desaparecia. Corrigido para `bg-[#172033]`
  fixo (sombra + anel subtil). Mesma causa-raiz nos overlays
  `bg-ink/60|40|55` (modais, gaveta mobile, setas do carrossel), agora
  `bg-black/*`. Os pares `bg-ink text-bg` (inversão intencional) não
  foram tocados.
- **Ícones iguais na barra de ferramentas do editor**: Ferramentas de
  imagem, Paletas de cor e AngoSocial AI usavam todos o `IconSparkle`.
  Agora: imagem → `IconWand`, paletas → novo `IconPalette`, AI mantém
  o sparkle, Fundo → novo `IconDroplet` (a paleta local foi promovida
  para `icons.tsx`). Na sidebar da app, Analytics repetia o `IconZap`
  de Ideias → novo `IconChart`.
- **Editor em ecrãs pequenos**: o canvas entrava sempre a 100%
  (ex.: Story 360×640) e obrigava a scroll nos dois eixos no telemóvel;
  a píldora de zoom (`bottom-20` absoluta) cobria as tabs do painel
  inferior. Agora o zoom ajusta-se automaticamente à área visível
  (ResizeObserver, até 100%) enquanto o utilizador não fizer zoom
  manual (-/+); botão **Ajustar** e Ctrl+0 repõem o encaixe. A píldora
  vive dentro da coluna do canvas (`bottom-3 right-3`) e o canvas
  centra com `m-auto` (centra quando cabe; scroll correcto quando
  não cabe, sem cortar a borda esquerda). Cabeçalho: estado guardado
  só em `md+`, carimbo só em `lg+`, Pré-visualizar só em `md+`
  (o Exportar já não é espremido em tablet).

### Correcções após teste no telemóvel (capturas do utilizador)

- **Ferramenta Formas "não funcionava"**: o menu Rectângulo/Elipse era
  inserido no fim da fila horizontal de ferramentas — fora do ecrã,
  depois de 15 botões. Agora é um popover `fixed` junto ao botão
  (por baixo da barra em <lg, à direita da rail em lg), com ícones
  SVG em vez de glifos Unicode.
- **Toolbar compacta**: visíveis apenas Selecionar, Texto, Imagem,
  Formas, Logótipo, Código QR e Fundo; as restantes 8 ferramentas
  vivem no menu **Mais** (•••) com icon + etiqueta — em telemóvel já
  não é preciso fazer scroll horizontal para chegar ao Fundo.
- **Painel Propriedades/Camadas/Legenda não rolava**: faltava
  `min-h-0` no contentor rolável (`flex-1 overflow-y-auto`), pelo que
  o conteúdo transbordava para fora do ecrã em vez de rolar por
  dentro. Corrigido (+ `overscroll-contain`, painel até 55dvh em
  telemóvel, scroll repõe no topo ao mudar de tab; Fundo abre o
  painel já expandido).
- **Zoom automático encolhia para 25%**: ajustar pela altura fazia o
  canvas ficar ilegível sempre que o painel abria. O ajuste por
  omissão passa a ser só pela **largura** (a altura rola na área do
  canvas, como no desktop).

### Correcção do cabeçalho mobile e do deslize horizontal (capturas 19:53/19:54)

- **Causa-raíz**: o `cn()` da app é só `join` (sem tailwind-merge), por
  isso `hidden` convivia com o `inline-flex` interno do `Button`/
  carimbo e perdia. No telemóvel apareciam RASCUNHO + Pré-visualizar
  + Exportar + Editar + título (≈480px de conteúdo fixo num ecrã de
  ~390px): o Exportar ficava cortado à direita e o menu "Editar"
  saía pelo lado esquerdo.
- **Correcção**: carimbo e Pré-visualizar embrulhados em `<span>`
  responsivos (`hidden lg:inline-flex` / `hidden md:inline-flex` —
  sem display base concorrente, escondem mesmo); elementos do
  cabeçalho com `shrink-0`. No telemóvel o cabeçalho é: voltar,
  título, Editar, Exportar.
- **Estrutura que "mexia" ao arrastar**: o overflow do cabeçalho
  tornava a página rolável na horizontal, por isso um gesto
  direita→esquerda sobre o canvas deslocava a página inteira
  (PÁGINAS→"GINAS", Propriedades cortada). Corrigido com
  `overflow-x: clip` no `html` (não quebra `sticky`), `overflow-x-clip`
  na raiz do editor e `overscroll-contain` na área do canvas: a
  estrutura fica fixa e só o canvas rola por dentro.

### Guardado automático à escolha do utilizador + aviso ao sair (pedido do utilizador)

O autoguardado era obrigatório e contínuo. Agora:

- **Interruptor "Guardado automático"** no menu Editar (Histórico →
  Guardar), persistido em `localStorage` deste dispositivo
  (sem migração nem alteração à BD). Por omissão continua activado,
  como antes. Leitura via `useSyncExternalStore` (sem mismatch de
  hidratação nem setState-em-efeito).
- **Modo manual**: alterações ficam "por guardar" e aparece o botão
  **Guardar** no cabeçalho (também aparece para repetir após erro).
  Activar o automático com alterações pendentes guarda-as já.
- **Aviso ao sair com alterações por guardar** (`saveState !== saved`):
  botão voltar (✕) do editor, botão "voltar" do navegador (entrada
  sentinela no histórico + modal) e fecho/recarga da aba
  (`beforeunload`, já existia). O modal oferece **Guardar e sair**,
  **Continuar a editar** e **Sair sem guardar**.
- Lógica de gravação extraída para `saveNow()` (sequência anti-
  respostas-atrasadas preservada; alterações durante um save
  invalidam a resposta antiga).

### Ronda 5 — biblioteca de elementos gráficos prontos (PR #7, branch `arena/b7e808ad-angosocial` a partir de `b68802c`)

- Novo tipo de elemento `graphic` (`src/lib/types.ts`): guarda apenas
  `{ type: "graphic", graphic: "<id>", fill }` — sem mudar base de dados
  nem templates; documentos antigos continuam a abrir.
- Biblioteca em `src/lib/graphics.ts`: 16 gráficos preenchíveis em grelha
  24×24 (Estrela, Coração, Raio, Explosão, Brilho, Seta, Coroa, Sol, Lua,
  Flor, Nuvem, Balão de fala, Diamante, Escudo, Cruz, Folha). Os 16 foram
  renderizados e inspeccionados visualmente antes de fechar.
- **Fonte única de verdade**: o mesmo `path` alimenta o ecrã (SVG inline
  em `CanvasRenderer.tsx`) e a exportação PNG/JPG (`Path2D` em
  `export-image.ts`), com a mesma matemática "meet" (escala centrada).
  O que se vê no editor é o que sai no ficheiro.
- Editor: botão **Elementos gráficos** abre uma grelha de biblioteca;
  tocar num gráfico insere-o centrado (34% do lado menor do post,
  cor predefinida `#FF6B4A`), já seleccionado. Cor, tamanho e posição
  editam-se nas Propriedades como nos outros elementos; aparece em
  Camadas pelo nome. Personalidades simples: um tom por gráfico.
  Para manter a barra compacta, o QR saiu da barra principal para
  "Mais" e o novo botão entrou no lugar.

### Ronda 6 — mais elementos, redes sociais e pesquisa (PR #8, branch `arena/6b951bbd-angosocial` a partir de `7b27bb7`)

- Biblioteca passa de 16 para **52 elementos**, em duas secções no modal:
  **Decorações** (36) e **Redes sociais** (16).
- Decorações novas desenhadas à mão (grelha 24×24, preenchimento sólido):
  Localização, Sino, Relógio, Microfone, Câmara, Telemóvel, Email,
  Presente, Cadeado, Chave, Play, Etiqueta, Percentagem, Fita prémio,
  Atenção, Música, Café, Avião, Carrinho e Tesoura. Furos (ex.: argola
  do relógio, lente da câmara) são sub-traçados no sentido inverso no
  MESMO path (regra nonzero do SVG/canvas); formas sem furos usam
  vários `paths` em união.
- Redes sociais: Instagram, Facebook, Messenger, WhatsApp, TikTok,
  YouTube, X, LinkedIn, Telegram, Pinterest, Snapchat, Threads,
  Discord, Twitch, Bluesky e Spotify — formas do projecto
  `simple-icons` (CC0-1.0), excepto o LinkedIn ("in") desenhado à mão
  (ausente da versão actual da biblioteca), verificado na mesma folha.
  Cada marca insere com a **cor oficial como predefinida**
  (`defaultFill`); continua editável nas Propriedades.
- **Pesquisa** no topo do modal (`graphicMatches` em `graphics.ts`):
  casa nome, id e palavras-chave (`keywords`, ex.: "zap" → WhatsApp,
  "musica" → Música), insensível a acentos e maiúsculas, com estado
  vazio + "Limpar pesquisa". Cabeçalho e pesquisa ficam fixos; só a
  grelha rola.
- Verificação: folha com os 52 elementos renderizada (resvg) e
  inspeccionada visualmente — todos reconhecíveis, furos correctos.
  Typecheck limpo, lint 0 erros, build 38 rotas. Sem alterações à BD.

### Ronda 7 — cor da marca ao inserir, sociais primeiro, mais redes e variantes (PR #9, branch `arena/3aa1e454-angosocial` a partir de `bb706a7`)

- **Corrigida a cor ao inserir**: o `addGraphic` usava `#FF6B4A` fixo
  (a edição para `g.defaultFill ?? "#FF6B4A"` da ronda 6 perdeu-se numa
  colisão de edições paralelas ao mesmo ficheiro) — os ícones sociais
  entravam laranja apesar de a grelha os mostrar na cor da marca.
  Agora inserem sempre na cor da marca (`defaultFill`), editável nas
  Propriedades. Lição: nunca duas edições ao mesmo ficheiro em paralelo.
- **Secção "Redes sociais" primeiro** no modal (a pesquisa filtra as
  duas secções, sociais sempre em cima).
- **+19 redes** do simple-icons (CC0): Meta, Reddit, Mastodon, Tumblr,
  Medium, Quora, Viber, WeChat, LINE, KakaoTalk, SoundCloud, Deezer,
  Apple Music, Patreon, Flickr, Dribbble, Behance, GitHub e Steam.
  (O pássaro do Twitter já não existe no simple-icons v16.)
- **Variantes desenhadas à mão** para redes principais:
  `instagramcheio` (quadrado sólido com a câmara vazada — anel por
  rectângulos arredondados inversos) e `youtubeplay` (anel + triângulo),
  inseridas junto à versão principal.
- Biblioteca: **73 elementos** (36 decorações + 37 sociais).
  Verificação: folha dos 21 novos renderizada e inspeccionada.
  Typecheck limpo, lint 0 erros, build 38 rotas. Sem alterações à BD.

### Ronda 8 — categorias rápidas, gradientes de marca (PR #10, branch `arena/22132281-angosocial` a partir de `7bd6a34`)

- **Categorias rápidas** no modal da biblioteca (botões por baixo da
  pesquisa): Todas · Mensagens · Música · Jogos · Vídeo · Fotos.
  `GRAPHIC_CATEGORIES`/`graphicMatchesCategory` em `graphics.ts`
  (casa por nome/id/`keywords`, sem acentos); combinam com a pesquisa
  de texto; fechar/inserir repõe "Todas". Estado vazio distingue
  "sem resultados para X" de "categoria vazia", com "Limpar filtros".
- **Gradientes de marca** nos gráficos: novo `GraphicGradient`
  (`angle` + `stops`) em `GraphicDef` e flag `gradient` no elemento
  (`types.ts`). Ao inserir um gráfico com gradiente, o elemento entra
  com `gradient: true`; mudar a cor nas Propriedades volta a sólido
  (`gradient: false`). Ecrã (SVG `<linearGradient>`, id `gg-<el.id>`)
  e exportação (`createLinearGradient` no espaço 24×24 sob o mesmo
  transforme) partilham `gradientEndpoints(angle)` — o que se vê é o
  que sai no PNG/JPG. Miniaturas da grelha com gradiente próprio
  (`gt-<id>`).
- Aplicado a: **Instagram** (gradiente oficial amarelo→laranja→rosa→
  roxo→azul, -45°) e **Instagram (cheio)** (mesmo gradiente sólido com
  a câmara vazada — a variante "não estava boa" em cor única);
  nova variante **Facebook (gradiente)** (azul claro→escuro, 45°),
  ao lado do Facebook sólido. Biblioteca: 74 elementos.
- Verificação: folha Instagram/Instagram cheio/Facebook/Facebook
  gradiente/YouTube renderizada (resvg) e inspeccionada — gradientes
  fiéis. Typecheck limpo, lint 0 erros, build 38 rotas. Sem BD.
- Nota de processo reforçada: na ronda 6/7 perderam-se edições por
  correrem em paralelo sobre o mesmo ficheiro (import, `fill` do
  `addGraphic` e o reset da pesquisa). Desde então: uma edição por
  mensagem a cada ficheiro, com confirmação por grep quando crítico.

### Ronda 9 — fotos gratuitas no editor (Pexels) (PR #11, branch `arena/c3ecac8e-angosocial` a partir de `ffe82c0`)

- Nova secção **"Fotos grátis (Pexels)"** no `ImageTool` do editor:
  pesquisa (texto/Enter + atalhos Negócios/Praia/Comida/Natureza/Moda/
  Café/Tecnologia/Fitness, rótulos PT com consulta EN), grelha de
  miniaturas com crédito do fotógrafo, paginação "Carregar mais",
  estados: a carregar (esqueletos), vazio, erro com nova tentativa e
  **não configurado** (503) com instruções de activação.
- Rota servidor `GET /api/stock?q=&page=` — chave **só no servidor**
  (`PEXELS_API_KEY`, nunca `NEXT_PUBLIC_`); sem chave responde 503
  `not-configured` sem inventar resultados. Normaliza para
  `{photos:[{id,thumb,full,photographer,alt}], page, totalResults}`;
  erros a montante → 502.
- Inserção: clique carrega a foto (`crossOrigin="anonymous"` —
  a CDN da Pexels serve `Access-Control-Allow-Origin: *`, tal como
  `export-image`/`bg-remove` já assumem) e chama o `onInsertImage`
  existente com o tamanho natural; o elemento guarda o URL estável
  da CDN (sem inchar o documento JSON com data URLs).
- **Activação (acção do utilizador, gratuita)**: registar chave em
  pexels.com/api e adicionar `PEXELS_API_KEY` nas variáveis da Vercel
  (e `.env.local` em testes locais), depois redeploy. Nome registado
  em `.env.example` (sem valores).
- Verificação: typecheck limpo, lint 0 erros, build com rota
  `/api/stock` compilada. A pesquisa ao vivo só pode ser validada
  com a chave presente (ambiente e CI não a têm) — estados sem
  chave verificáveis na preview. Sem alterações à BD.
- Fora desta ronda (pedidos registados, por ordem): edição do logo
  oficial do site (aguarda activos/direcção do utilizador), modelos
  por época/promoção com filtros na galeria inicial, e o fluxo de
  convites de equipa — este último **não** toca produção sem
  verificação prévia em staging (link privado sem email automático,
  papéis por projecto, 409 para emails já registados; nunca testar
  com destinatários reais a partir daqui).
- Correcção pós-preview da ronda 9: a Pexels **pausou a emissão de
  novas chaves** ("New API key issuance is currently paused", captura
  do utilizador). A rota `/api/stock` passou a **cadeia de fontes**:
  Pexels (só se `PEXELS_API_KEY` existir) → **Openverse** (sem chave,
  licenças abertas; cache 1h porque o limite anónimo de pesquisa é
  baixo) → **Wikimedia Commons** (sem chave, User-Agent descritivo,
  cache 1h). Primeira fonte com HTTP OK vence (mesmo com zero
  resultados); todas a falhar → 502. Resposta ganha `provider` +
  `hasMore`; o editor credita a fonte real sob a grelha e o título
  passou a só "Fotos grátis". Resultado: a funcionalidade **funciona
  já sem qualquer chave**; a Pexels entra sozinha se/quando houver
  chave. Shape da Openverse verificado contra a API real.

### Logótipo — novo símbolo (apenas assets, commit separado no PR #11)

- Inspecção prévia: existiam **duas identidades** — `public/logo.svg`
  (e cópia em `src/app/icon.svg`): tile indigo com linhas finas, "A"
  fino e barra coral minúscula (ilegível a 16–32px); e
  `public/angosocial-app-icon.png` (favicon): gradiente
  laranja/rosa/roxo com "A" curvo e bolha de partilha detalhados
  (path AI, frágil a tamanhos pequenos e fora da paleta declarada).
- Novo símbolo único (64×64, vectorial limpo, sem gradientes nem
  linhas finas): tile indigo `#4F46E5` (mantido), "A" branco bold de
  ápice plano com travessa, e **nó coral `#FF6B4A` integrado no ápice**
  (ligação social; sobrevive a 24px). Desenhado e comparado em
  variantes (_actual/V1/V2/V3/V4 e refinamentos) em folhas resvg
  (fundos claro/escuro × 16/24/32/48/128px) antes de aplicar.
- Arquivos substituídos (mesmos caminhos — zero alterações de código,
  `alt=""` e wordmark HTML mantidos): `public/logo.svg`,
  `src/app/icon.svg`, `public/angosocial-app-icon.png` (512px
  gerado do SVG). Onde aparece: landing (2 cabeçalhos), login,
  registo, recuperar, redefinir, sidebar da app (3 sítios) e favicon.
- Reversão trivial: `git revert <commit-do-logo>` repõe os três
  ficheiros do estado anterior (`ffe82c0`).
- Publicação: **não integrada em produção sem pedido explícito**
  (brief do utilizador). Nota: por a sessão estar ligada ao branch
  do PR #11 (fotos), este commit viaja nesse PR até haver decisão;
  o merge passa a publicar as duas frentes.

### Logótipo v3 — símbolo "M Encaixe" (M1 + M6, apenas assets)

- Após o símbolo "A" do PR #11, o utilizador rejeitou duas folhas de
  exploração (variações do "A" e direcções radicais sem letra) e
  escolheu o conceito **M · Encaixe**: dois quadrados sobrepostos na
  diagonal (indigo atrás, coral à frente) = peças que se ligam,
  pessoas/equipa. Refinamentos comparados em folha resvg
  (M1 equilibrado/M2 fundido/M3 indigo à frente/M4 favicon/M5 ponto/
  M6 azulejo × fundos claro/escuro × 16–128px).
- Aplicação (combinação aprovada pelo utilizador):
  - `public/logo.svg` = **M1 transparente** (cabeçalhos, login,
    registo, recuperar, redefinir, sidebar): quadrados 28px rx7 em
    diagonal 45°, respiro transparente de 2px obtido por máscara SVG
    (sem halo de fundo — legível sobre claro e escuro).
  - `src/app/icon.svg` + `public/angosocial-app-icon.png` (512px) =
    **M6 em azulejo** indigo (favicon/ícone de app): quadrado branco
    à frente + coral atrás, legível a 16px.
- Zero código tocado (mesmos caminhos; `alt=""` e wordmark HTML
  inalterados). Reversão: `git revert <commit>` repõe o símbolo "A"
  do PR #11. Publicação só após confirmação explícita do utilizador.

### Glow-up homepage + relatório das 15 personas (visual + fricções)

- Com base no relatório exploratório (15 personas sintéticas) e nos
  ecrãs assinalados pelo utilizador, âmbito aprovado: glow-up visual
  + correcções de fricção, **começando pela homepage** (sidebar/
  topbar da app ficam para a ronda seguinte; preview ampliada dos
  templates não foi incluída).
- Homepage: header com blur/backdrop mais definido; hero com brilho
  suave atrás da preview e chip "Template editável"; microcópia
  honesta nos CTAs ("sem cartão · conta em ~1 min para editares" no
  hero/final, "abre o editor depois da conta gratuita" no editor,
  "o calendário não publica automaticamente" no planeamento).
  Galeria (TemplatesShowcase): setas de scroll no desktop, hint de
  swipe no mobile, cartões ligam a `/templates?template=<id>` e
  badge "Grátis" em verde consistente.
- Templates: pesquisa por **tokens normalizados** (sem acentos,
  story/stories uniformizado) sobre nome+categoria+tags+**texto dos
  designs** (extraído dos elementos de texto do canvas) com ranking
  por correspondência — "promoção roupa" e "sumo" já encontram
  resultados; estado vazio com sugestões de categoria. Badge
  "Grátis" nos cartões não-premium. Anónimo: botão diz "Criar conta
  grátis para usar", toast nos favoritos, e o template escolhido é
  **preservado** (sessionStorage + parâmetro `?template=`) e abre no
  editor após o registo/sessão. Grelha 1 coluna <420px, hint de
  swipe nas categorias, placeholder com exemplos.
- Ajuda: pesquisa **ao vivo** (filtra artigos por tokens, contagem
  de resultados, estado vazio com limpar, detalhes abertos durante
  a pesquisa, "Mais procurados" oculto ao pesquisar).
- Cabeçalhos de Templates/Ajuda/Planos passam a usar o símbolo M
  (`/logo.svg`) em vez da antiga letra "A" em tile.
- Validação: typecheck limpo, lint 0 erros/214 warnings (baseline),
  build local com stub de fonte restaurado (diff zero), teste de
  réplica da lógica de pesquisa nos casos das personas
  (promoção roupa/sumo/story/stories/sem acento/sem resultado).
  Sem alterações a Supabase, dados ou fluxos de convite.

### Sidebar agrupada + topbar (mesma ronda, PR #13)

- Sidebar desktop e gaveta mobile passam a usar `NAV_GROUPS`
  (Geral: Dashboard/Calendário/Meus conteúdos · Criar: Criar
  publicação/Templates/Ferramentas/AngoSocial AI/Ideias/Imagem ·
  Análise: Concorrentes/Ligações/Analytics · Espaço de trabalho:
  Biblioteca/Projetos/Marcas · Conta: Equipa/Definições) — os 17
  destinos mantêm-se; o título do grupo fica em destaque quando
  contém a rota activa. Gaveta mobile ganha rodapé com Ajuda.
- Topbar: fundo translúcido com blur (consistente com a homepage);
  placeholder honesto "Pesquisar nos teus conteúdos…" (a pesquisa
  vai a `/conteudos?q=`, que o PostsClient sincroniza — pesquisa
  global de templates/projetos não existe ainda); atalho
  **Ctrl/Cmd+K** foca o campo (dica "Ctrl+K" visível); selector de
  marca visível desde `lg` e com a cor da marca **seleccionada**
  (antes usava sempre a 1ª marca); botão de conta mostra o primeiro
  nome em ecrãs largos; tooltips em notificações/ajuda; dropdown
  de notificações limitado a `100vw-2rem`.
- Validação: typecheck limpo (após corrigir `full_name` nullable),
  lint 0 erros/214 warnings, build local com stub restaurado.

### Telas de auth redesenhadas + Google (Supabase OAuth) + demo renovado

- Novo `AuthLayout` (formulário + painel de marca com o template de
  demonstração real emoldurado, chip "Grátis" e checklist) usado por
  login, registo, recuperar e redefinir; erros em alerta estilizado.
  `PasswordInput` (AuthExtras) com mostrar/ocultar palavra-passe
  (novo `IconEyeOff`) nos 4 ecrãs aplicáveis.
- **GoogleButton** via Supabase: `signInWithOAuth({provider:"google",
  redirectTo: "<origin>/auth/callback?next=/dashboard"})` — o
  callback existente troca o código por sessão; utilizadores novos
  passam pelo gate de onboarding. **Activação (dashboard, fora do
  código):** Supabase → Authentication → Providers → Google (Client
  ID/Secret de um projecto Google Cloud) e Redirect URLs com
  `https://angosocial.vercel.app/auth/callback` + wildcard de
  previews. Até lá, o botão mostra erro na página e o login por
  email não é afectado. Login com Apple não foi adicionado.
- Template de demonstração (`landing-data.ts`): HERO_POST e
  BRAND_POST redesenhados com eyebrow da marca, divisor coral,
  brilhos decorativos (elipses com opacidade), chávena reposicionada
  e rodapé informativo ("Aberto todos os dias · 7h–19h" no hero).
  Verificado por render resvg aproximado (fontes diferem do Archivo).
- Homepage: brilho suave atrás das provas do editor e do Brand Kit,
  calendário com o dia actual destacado ("Hoje" em 23 Dez 2026) e
  linha de gradiente no topo do footer.
- Validação: typecheck limpo, lint 0 erros/214 warnings, build
  local com stub restaurado (diff zero). Publicação única de todo o
  PR por instrução expressa do utilizador ("publicar tudo de uma vez").

### Correcção: onboarding repetia para quem entrava com Google (+ ecrã branco)

- Causa raiz (verificada na BD de produção): não existe trigger que crie a
  linha em `profiles` para utilizadores OAuth — 2 dos 4 utilizadores de
  `auth.users` não tinham perfil. O fim do onboarding fazia
  `UPDATE profiles SET onboarding_done=true`, que afectava 0 linhas sem
  erro, e o gate do layout voltava a mandar para `/onboarding` em cada
  login.
- `auth/callback`: após trocar o código/sessão, garante a linha em
  `profiles` (upsert com `ignoreDuplicates`, com nome/avatar dos
  metadados Google) — cobre OAuth, convites, confirmação de registo e
  magic links; utilizadores existentes não são tocados.
- Onboarding `finish()`: **upsert** de `onboarding_done` (só essa coluna,
  para não apagar o nome do registo) + SELECT de confirmação antes de
  sair; saída para `/dashboard` por navegação completa (sem cache do
  router com o layout antigo).
- Layout da app: o gate do onboarding resolve-se só com a consulta ao
  perfil, antes de marcas/notificações — redirects mais rápidos em
  ligações lentas. Metadados Google (`name`/`picture`) como fallback de
  nome/avatar.
- Anti-flash branco: cor de fundo do tema em `<style>` inline no
  `<head>` (antes do CSS global) e novo `src/app/(app)/loading.tsx` com
  logo + "A carregar a tua conta…".
- Sem escritas na BD de produção nesta correcção (só SELECTs de
  diagnóstico); utilizadores já afectados fazem o onboarding uma última
  vez após o deploy.

### Auditoria completa (erros/bugs/vulnerabilidades) + editor: resize 4 cantos + menu duplo clique

- Dependências: `npm audit` = **0 vulnerabilidades**. Sem segredos no
  cliente (chaves só por `process.env` no servidor), `.env.example`
  limpo, scripts lêem `.env.local`. `dangerouslySetInnerHTML` só no
  script de tema estático. `next` do login já era saneado.
- **Corrigido — `/api/stock` sem autenticação:** qualquer pessoa podia
  usar a rota para gastar quotas Pexels/Openverse/Wikimedia. Passa a
  exigir sessão (401) e limita `q` a 120 caracteres.
- **Corrigido — headers de segurança** em `next.config.ts`
  (nosniff, X-Frame-Options DENY, Referrer-Policy,
  Permissions-Policy, HSTS) e removido o `allowedDevOrigins` de
  sandbox que estava commitado. Sem CSP (a testar com cuidado:
  fontes Google + imagens externas + Supabase partiriam com uma
  política errada).
- **Crítico (BD, validado em staging, produção pendente de confirmação):**
  `profiles` tinha grants de escrita ao nível da tabela para
  `authenticated` + policy só por `id` → qualquer utilizador podia
  auto-promover-se a `role='admin'` (abria as páginas de administração
  AI e as funções SECURITY DEFINER `ai_admin_*`), `plan='pro'` e
  `ai_daily_limit` gigante via PostgREST. Nova migração
  `202612240001_protect_privileged_columns.sql`: revoga escritas
  gerais e concede só as colunas que a app escreve
  (insert: id/full_name/avatar_url/onboarding_done; update:
  full_name/avatar_url/onboarding_done) e revoga escritas em
  `subscriptions`. **Aplicada e verificada em staging**; em produção
  aguarda confirmação expressa (bem como a migração de convites
  `202612220001`, já validada em staging e nunca aplicada em
  produção — sem ela, convites/RLS de equipas estão mortos em prod).
- Policies observadas em produção: restantes tabelas com RLS por
  dono ✔; `ai_providers`/`ai_settings` legíveis por autenticados mas
  **sem segredos** (só nomes de variáveis) ✔; `comments` legível por
  anon e `team_members` legível por qualquer um — ambas corrigidas
  pela migração `202612220001` (pendente em produção).
  `meta_oauth_states` deny-all ✔. Funções edge (gateway AI) vivem só
  no dashboard — fora do alcance desta auditoria ao repo.
- Editor — **resize pelos 4 cantos** (NW/NE/SW/SE): o canto oposto
  fica fixo, tamanhos mínimos, **Shift mantém a proporção**.
- Editor — **menu de atalho por duplo clique (ou botão direito)** no
  elemento: editar texto inline (se texto), cor (texto ou fill,
  com paleta da marca + personalizada), opacidade, duplicar,
  trazer para a frente/enviar para trás e apagar. Fecha com clique
  fora, scroll do canvas ou Escape; uma única entrada no histórico
  por sessão do menu.
- Validação: typecheck limpo, lint 0 erros (213 warnings), build OK
  com stub de fonte restaurado. Sem escritas em produção nesta entrega.

### Produção: migrações de segurança aplicadas + menu do editor por pressionar

- Com confirmação expressa do utilizador, aplicadas em **produção**
  (`qioynwnxerzmmouznukv`): `202612220001` (convites de equipa +
  policies de participantes em comments/team_members + funções
  `is_project_admin`/`is_project_participant`/
  `can_view_post_comments`/`accept_pending_team_invitations`) e
  `202612240001` (colunas privilegiadas de `profiles` protegidas;
  escritas de utilizador revogadas em `subscriptions`). Verificado
  por leitura: tabela/funções/policies novas em vigor, grants de
  `authenticated` em `profiles` limitados a
  id/full_name/avatar_url/onboarding_done.
- Editor: o menu de opções rápidas do elemento deixa de abrir por
  duplo clique e passa a abrir ao **pressionar e segurar** (~0,5s
  quase sem mover; vibração breve no telemóvel; arrastar cancela;
  durante o gesto o elemento não se move). Botão direito continua
  a abrir o mesmo menu no desktop.

### Headers uniformes, apagar conteúdos, onboarding de sector, grupos no editor e super-painel admin

- Headers de secção uniformizados (chip de ícone + barra de destaque):
  Equipa (todos os cartões e modais de convite incluídos), Definições
  (5 cartões) e detalhe do dia no Calendário. Os H1 de página já eram
  consistentes entre rotas.
- Conteúdos: **apagar publicação** na grade e na lista, com
  confirmação em dois passos ("Apagar mesmo / Não") e remoção
  imediata da vista.
- Onboarding: correcção do objectivo "Crescer seguidores" (espaço à
  frente no texto impedia o estado activo da opção); Continuar exige
  tipo de negócio + ≥1 rede + objectivo; a área/objectivo/redes são
  guardados em `profiles` (migração `202612240002`, aplicada em
  staging — grants de coluna incluídos; produção pendente de
  confirmação) com fallback seguro se as colunas ainda não existirem,
  e `brands.sector` passa a receber a área. Templates: sem pesquisa,
  os modelos da área do utilizador aparecem primeiro (chip "Ordenado
  para a tua área").
- Editor — **agrupar elementos**: `groupId` em `CanvasElement`;
  Shift+clique faz selecção múltipla; agrupar/desagrupar no painel de
  propriedades e no menu de pressionar; grupo move-se junto (com
  snap), redimensiona pela caixa envolvente (4 cantos, Shift =
  proporção), apaga/duplica como unidade. Caixa do grupo com
  puxadores próprios e etiqueta "Grupo · N elementos".
- **Super-painel admin** (`/admin`, grupo "Administração" na sidebar
  só para `role='admin'`): estatísticas do site (utilizadores, pagos,
  admins, publicações, templates, marcas, projectos, convites
  pendentes), utilizadores com **ID único AS-XXXXXXXX** (derivado do
  UUID, também visível em Definições), pesquisa, **activar/remover
  PRO** (profiles.plan + subscriptions), conceder/remover admin e
  eliminar contas — tudo via `/api/admin/users` a verificar o papel
  no servidor com service-role (`src/lib/admin-server.ts`).
  Templates oficiais via `/api/admin/templates`: criar a partir de
  uma publicação (categoria livre = qualquer mercado), editar
  nome/categoria, activar/desactivar, PRO/grátis, apagar. `Profile`
  ganha `role`; proxy protege `/admin`.
- Validação: typecheck limpo, lint 0 erros, build OK com stub
  restaurado. Migração de sector aplicada só em staging.

### Painel admin v2: editar templates do catálogo e gestão completa

- Migração `202612240002` (user_sector) aplicada também em produção
  (versão `20261224114803`) e conta do proprietário promovida a
  `role='admin'` em produção.
- **Editar desenho de templates apresentados aos utilizadores**:
  botão "Editar desenho" em cada template abre
  `/admin/templates/[id]` — o editor completo reutilizado com
  `templateId` (guarda via `/api/admin/templates`, acção
  `update-design`, com validação do documento e limite de tamanho;
  sem separador de legenda/estado, sair volta ao `/admin`). A rota
  repete a verificação `role='admin'` e lê o template com
  service-role (inclui inactivos; badge "Oficial" quando owner nulo).
- Templates no painel: pesquisa (nome/categoria/descrição/tags/
  formato, sem acentos) + filtros activo/oculto e PRO/grátis +
  ordenação; painel "Editar" por template com nome, categoria,
  descrição, tags, **substituir desenho a partir de uma publicação**
  (`replace-from-post`, com confirmação) e **duplicar** como cópia
  inactiva (`duplicate`). `update-meta` passa a aceitar
  descrição/tags.
- Utilizadores: pesquisa por nome/email/código AS/UUID (com ou sem
  hífens)/área/objectivo, filtros de plano (incl. Team e pagos),
  papel, área (distinta real) e onboarding, ordenação (recentes,
  antigos, nome, email, publicações) e contagem "X de Y".
  Paginação Auth até 1000 contas (antes 200 cortava emails).
  Linha expandível "Detalhes": UUID/código copiáveis, email
  confirmado, último acesso, objectivo/redes, contagens de
  publicações/marcas/projectos (paginadas por owner), edição de
  nome/área, plano por select, confirmar email, link de
  recuperação (`generateLink` recovery, só para o admin copiar) e
  copiar email. Novas acções em `/api/admin/users`:
  `update-profile` (com fallback se faltar a coluna de área),
  `confirm-email`, `recovery-link`.
- Estatísticas novas (novos 7/30 dias, onboarding pendente,
  templates PRO/inactivos), navegação interna por âncoras, exportação
  CSV da lista visível de utilizadores e secção "Actividade recente"
  (registos, publicações editadas, templates) com atalhos.
- Sem migração nova: tudo via colunas e APIs existentes.

### Capas no admin, editor mobile, formas com imagem e templates novos

- **Capas dos templates no painel admin**: miniatura preguiçosa
  (IntersectionObserver) por linha, via `GET /api/admin/templates/[id]`
  (só `admin`; devolve só a 1ª página do desenho) renderizada com
  `CanvasRenderer` na proporção real; tocar na capa abre o editor do
  template. Sem carregar todos os documentos na página.
- **Editor no telemóvel**:
  - menu de opções rápidas (pressionar e segurar) abre como **folha
    inferior rolável** em ecrãs <640px (nunca cortado); no desktop a
    altura reservada passou a 500px e o menu rola se preciso;
  - puxadores de redimensionar maiores no telemóvel (28px) e etiqueta
    do elemento dentro da caixa em ecrãs pequenos (não cortada no topo);
  - **toque simples** num elemento abre o painel de Propriedades
    (antes ficava recolhido por omissão em <lg);
  - **toque duplo no fundo** do canvas alterna zoom (ampliar/ajustar),
    só em dispositivos de toque e fora dos elementos;
  - botões da barra de zoom maiores no telemóvel; botões do menu de
    opções com alvo de toque maior.
- **Formas preenchidas com imagem**: novo campo opcional
  `CanvasElement.fillImage` (+ `fit` cover/contain existente).
  Nas Propriedades de rect/elipse/linha: "Preencher forma com
  imagem…" (upload até 8 MB, data URL como as outras imagens),
  pré-visualização, substituir/remover e Preencher/Caber; escolher
  uma cor sólida volta a tapar a imagem. Renderizado em
  `CanvasRenderer` (img recortada pela forma) e na exportação
  (`export-image`: clip pelo traçado + `drawCover`), incluindo em
  templates/PNG/JPG.
- **Galeria de templates**: categorias de mercado criadas pelo admin
  ganham filtro próprio (antes só as oficiais), filtro
  Todos/Grátis/PRO com contagens, selo "Novo" (30 dias face ao mais
  recente) e descrição do template no cartão.
- **10 templates novos** na migração `202612240003_more_templates.sql`
  (promo relâmpago, menu de restaurante, salão de beleza PRO, story
  de lançamento, festa/evento PRO, serviços, testemunho 5 estrelas,
  produto PRO, frase minimalista e carrossel "3 dicas" de 4 páginas;
  4 PRO). Idempotente por nome+owner nulo; JSON validado e colunas
  conferidas em produção (staging não tem a tabela `templates`, por
  isso não foi lá aplicado). **Aplicada em produção** em 2026-12-24 com
  confirmação explícita (migração `more_templates`
  v`20261224133223`): catálogo 25 → **35 templates, 4 PRO**, carrossel
  com 4 páginas verificado.
- Validação: typecheck limpo, lint 0 erros, build OK com stub
  restaurado.

### Painel de notificações cortado no telemóvel (correcção)

- O dropdown de notificações era `absolute right-0 w-[min(330px,…)]`
  ancorado ao botão do sino — que **não** está na extremidade direita
  do ecrã (tem o avatar da conta à direita). Em telemóveis estreitos
  os 330px estendiam-se para fora à esquerda e o texto aparecia
  cortado ("NOTIFICAÇÕES" → "CAÇÕES").
- Correcção em `AppShell.tsx`: em ecrãs <640px o painel é agora
  `fixed inset-x-4 top-[4.5rem]` (largura do ecrã com margens de
  16px, logo abaixo do topo), com lista rolável interna
  (`max-h-[100dvh-6rem]`, título e "Marcar todas como lidas" fixos).
  Em ≥640px mantém o dropdown absoluto à direita do sino
  (`w-[min(340px,…)]`, `max-h-[70dvh]`). O menu da conta ganhou o
  mesmo limite `w-[min(15rem,100vw-2rem)]` + rolagem por segurança.

### Galeria de templates quase instantânea (carregamento server-side + cache)

- **Antes**: `/templates` era 100% cliente — ao montar fazia
  `templates select *` + `auth.getUser()` + `favorites` a partir do
  browser e só depois construía ~35 `CanvasRenderer`; em telemóveis/
  ligações lentas eram segundos de esqueleto.
- **Agora** (`src/lib/templates-catalog.ts` + page server):
  - `getCatalogTemplates()` com `"use cache"` (tag `templates`,
    `stale 120s / revalidate 300s / expire 1800s`), cliente anon de
    chave pública, só colunas necessárias, activos ordenados. Erro de
    leitura não é cacheado — a página mostra o estado de erro.
  - `page.tsx` (Server Component) resolve em paralelo catálogo
    (cache), favoritos e `business_sector` do perfil (fallback:
    primeira marca com sector, como antes). Sessão lida do cookie com
    `getSession()` (sem rede; RLS/JWT validam nas queries seguintes).
  - Os links de navegação fazem prefetch do RSC destas rotas, por
    isso o clique em "Templates" encontra a resposta pronta.
  - `loading.tsx` com esqueleto igual à grelha: feedback imediato
    durante a resolução.
- **Cliente** (`TemplatesGrid.tsx`): recebe `templates/favs/userId/
  sector/loadError` por props (sem fetch ao montar); cartões
  memoizados (`React.memo`, props primitivos `isFav/isNew`, callbacks
  estáveis via `useCallback` + ref de favoritos); texto pesquisável
  pré-calculado uma vez; contagens pré-calculadas.
- **`LazyCanvas`**: o canvas de cada cartão só monta quando o cartão
  está a ≤800px do viewport (IntersectionObserver); antes pinta uma
  caixa com a proporção e o fundo (`doc.bg`) reais — zero saltos de
  layout e nenhum custo de construir canvases fora do ecrã.
- **Invalidação**: mutações bem-sucedidas em
  `/api/admin/templates` (route handler) chamam
  `revalidateTag("templates", "max")`, por isso criar/editar/
  activar/premium/apagar aparece logo na galeria (TTL de 300s como
  rede de segurança).
- Validação: typecheck limpo, eslint limpo nos ficheiros tocados,
  build OK com stub restaurado; smoke local do caminho público/erros
  (200 com estado de erro quando a BD não responde).

### Ligações e Analytics quase instantâneos

- **`/ligacoes`**: o estado das contas era só carregado no browser
  (Edge Function `social-import` ao montar, com arranque a frio) e
  entretanto a página mostrava estados falsos ("nenhuma conta
  ligada", botão desactivado). Agora:
  - `getSocialStatusServer()` (`src/lib/social-server.ts`) chama a
    mesma acção `status` a partir do servidor, com o access token da
    sessão (`getSession`, sem rede), timeout de 4s e `no-store`;
    falha devolve `null` (best-effort, nunca bloqueia além do timeout).
  - `ConnectionsClient` recebe `initialStatus` por props e guarda-o
    em `sessionStorage` por utilizador
    (`angosocial:socialStatus:<userId>`): revisitas pintam com a
    cache de imediato e revalidam em segundo plano (SWR silencioso);
    sem cache nem estado do servidor mostra esqueleto próprio
    (`statusPending`) em vez de estados falsos. Acções (actualizar/
    desligar) continuam a recarregar e actualizam a cache.
  - `loading.tsx` próprio: esqueleto ao clicar enquanto o RSC resolve.
- **`/analytics`**: já era server-side; ganhos:
  - `loading.tsx` próprio (KPIs + cartões), feedback imediato e
    parte do prefetch do link;
  - query de posts sem `width,height` (não usados); contagem de
    ficheiros com `{count:"exact", head:true}` em vez de descarregar
    todos os ids; `pages` mantém-se (contagens de carrosséis — o
    PostgREST não expõe `jsonb_array_length` sem RPC).
  - Sem cache de servidor de propósito: os agregados mudam quando
    crias/editas posts no editor; 300s de stale mostraria números
    errados logo a seguir a publicar.
- Validação: typecheck limpo, eslint 0 erros nos ficheiros tocados
  (1 warning pré-existente: `val` não usado em analytics), build OK
  com stub restaurado; smoke local: ambas redirecionam ao login sem
  sessão (307), sem 500.

## Publicação automática no Instagram (2026-12-24)

Publicar e agendar directamente na conta Instagram ligada (Unified
Login em `meta-oauth`), sem sair do editor:

- **Edge Function `social-publish`** (só no Supabase; código versionado
  em `supabase/functions/social-publish/index.ts`, `verify_jwt:false`
  com validação manual — JWT do utilizador na acção `publicar`,
  header `x-cron-secret` == secret `SOCIAL_CRON_SECRET` na acção
  `publicar-agendados`):
  - `publicar {post_id}`: cria media container (imagem única ou
    carrossel), espera `FINISHED`, publica via Graph `v27.0` com o
    token de `social_accounts` (nunca sai do servidor), posta o
    primeiro comentário (best-effort) e marca `status=publicada`,
    `published_at`, `published_media_id`. Erros têm tradução PT
    accionável (token expirado, permissão/revisão da Meta pendente,
    imagem ilegível) gravada em `posts.publish_error`.
  - `publicar-agendados`: publica os `status='agendada'` vencidos
    (máx. 10 por chamada); chamado de minuto em minuto pelo pg_cron.
- **Browser** (`src/lib/publish.ts`): a Graph API só publica a partir
  de URLs públicos, por isso renderiza cada página (`renderToBlob`),
  guarda os JPGs no bucket público **`published-media`** (pasta por
  utilizador, escrita só do dono) e grava as URLs em
  `posts.media_urls` antes de chamar a função. Para agendamentos a
  imagem é a do momento em que se agenda (o servidor não renderiza).
- **Migração `202612240004_auto_publish`**: colunas `media_urls`,
  `published_at`, `published_media_id`, `publish_error` em `posts`;
  índice parcial de agendadas; bucket `published-media` público com
  políticas read-pública/write-dono; pg_cron `publicar-instagram-agendados`
  + pg_net a chamar a função com segredos do Vault
  (`social_cron_secret`, `supabase_publishable_key`). A URL do cron
  tem a ref do projecto escrita — ao aplicar noutro projecto, trocar.
- **UI**: painel «Publicação automática · Instagram» na tab Legenda
  do editor (conta ligada/expirada, publicar agora, publicar
  automaticamente na data escolhida, último erro) e botão de
  publicar + erro na lista de conteúdos. Substitui a nota antiga
  «publicação direta chega numa fase futura».
- **Validação**: aplicado e testado primeiro em staging
  (ydzkehpjmhmagdjosmww): cron 200 vazio, segredo errado 401, sem JWT
  401. Depois em produção (qioynwnxerzmmouznukv) com confirmação.
- **Limite Meta**: contas com papel na app Meta publicam já; contas
  fora dos papéis exigem `instagram_content_publish` aprovada na
  revisão da app — o erro exacto aparece na publicação.

## Login directo com Instagram (2026-12-24)

O diálogo Unified Login passou a recusar **antes do consentimento**
com "Facebook Login is currently unavailable for this app" (bloqueio
do lado da app Meta — configuração `config_id` inválida/`None` ou app
em Development sem papel para a conta usada). Diagnóstico: 6 estados
criados e 0 callbacks em produção; `social_accounts` vazia.

- **`meta-oauth` ganha dois fluxos** (coluna `flow` em
  `meta_oauth_states`, migração `202612240005_instagram_login`):
  - `instagram` (recomendado): Instagram Login API —
    `instagram.com/oauth/authorize` (sem Facebook Login nem
    `config_id`), troca em `api.instagram.com/oauth/access_token`,
    token long-lived via `graph.instagram.com/access_token`
    (`ig_exchange_token`, ~60 dias), perfil em `graph.instagram.com`
    com rejeição de contas pessoais (`conta_pessoal`). Fica com
    `scope='instagram_login'`. Requer no dashboard Meta o redirect
    URI registado no produto Instagram ("API setup with Instagram
    login").
  - `unified`: comportamento anterior, intacto.
- **Hosts Graph por conta**: `social-publish` e `social-import`
  (`metricas`) usam `graph.instagram.com` quando
  `scope='instagram_login'`, senão `graph.facebook.com/v27.0`
  (mesmos endpoints de media/métricas).
- **UI Ligações**: dois botões — "Ligar com Instagram" (primário) e
  "Ligar via conta Meta" (Unified Login). Erros de callback com
  motivo legível (`conta_pessoal`, `sem_contas_partilhadas`).
- As três funções passaram a estar **versionadas no repo**
  (`supabase/functions/meta-oauth|social-import|social-publish`);
  em staging só existia a `social-publish` (+ tabela
  `meta_oauth_states` criada à parte). Validação staging: start sem
  JWT → 401; callback com estado inventado → 303
  `reason=estado_expirado`.
