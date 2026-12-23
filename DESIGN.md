---
name: AngoSocial
description: Publicações profissionais para as redes sociais — o livro de caixa das tuas marcas.
world: "livro-de-caixa"
colors:
  ground: "#F7F8FC"
  surface: "#FFFFFF"
  surface-2: "#F1F3F9"
  primary: "#4F46E5"
  primary-deep: "#4338CA"
  primary-soft: "#EEF0FF"
  accent: "#FF6B4A"
  accent-soft: "#FFF1ED"
  ink: "#172033"
  ink-muted: "#6B7280"
  border: "#E5E7EB"
  rule: "#E8EBF4"
  ok: "#10B981"
  warn: "#D97706"
  bad: "#EF4444"
  dark-ground: "#12141A"
  dark-surface: "#1A1D26"
  dark-ink: "#F2F4F8"
  dark-primary: "#8B8BF9"
  dark-accent: "#FF8566"
typography:
  display:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "3.5rem"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 800
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 700
    lineHeight: 1.3
  body:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.6875rem"
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: "0.14em"
rounded:
  card: "14px"
  control: "12px"
  pill: "999px"
  stamp: "6px"
  canvas: "24px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "40px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "#FFFFFF"
    rounded: "{rounded.control}"
    height: "40px"
  button-primary-hover:
    backgroundColor: "{colors.primary-deep}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    height: "40px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    height: "44px"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
  chip-active:
    backgroundColor: "{colors.primary}"
    textColor: "#FFFFFF"
    rounded: "{rounded.pill}"
---
# Design System: AngoSocial

## Overview
**Creative North Star: "Livro de Caixa"** — a interface é o livro de razão de uma banca angolana: papel pautado onde os números vivem, carimbos de borracha que assentam sobre os estados, e uma coluna rítmica que faz o calendário parecer uma folha de contabilidade. O mundo carrega a página, mas nunca se torna uma ilustração dele: o pautado só aparece onde há dados, os carimbos só assentam onde há estado, e o coral marca só o que exige ação.

Rejeições confirmadas: nada de gradientes roxo-azul de SaaS genérico, nada de grelhas de cartões idênticos sem hierarquia, nada de Inter-everything, nada de ícone-tile-acima-do-heading como estrutura de secção. A escala, o chão e a forma são idênticos entre formatos — um quadrado 1080×1080 e um story 1080×1920 partilham a mesma gramática, só mudam as proporções.

**Key Characteristics:**
- Estados são carimbos (RASCUNHO → APROVADA → AGENDADA) que assentam com uma rotação mínima
- Pautado (linhas de 32px) exclusivamente em superfícies de dados: calendário, estatísticas, contadores
- Numerais tabulares em todo o sitio onde há quantidades, horas ou valores em Kwanza
- Marca: fundo #F7F8FC, cartões brancos, indigo #4F46E5 a trabalhar, coral #FF6B4A só para destaque
- Copy PT-AO direta, dados de demonstração angolanos rotulados como sintéticos

## Colors
Paleta de chão claro com dois volantes: indigo para trabalho, coral para urgência — e um sistema escuro neutro que preserva o contraste do canvas.
### Primary
- **Ledger Indigo** (#4F46E5): ações primárias, links, filtros ativos, carimbos de destaque, marca AngoSocial.
- **Indigo Deep** (#4338CA): estado hover/pressed dos botões primários.
- **Indigo Soft** (#EEF0FF): fundos de seleção, anéis de foco suaves, chips ativos em superfícies claras.
### Tertiary
- **Stamp Coral** (#FF6B4A): barra de carimbo do logo, badges de contagem, sublinhados de destaque, CTA de urgência no canvas. Nunca em texto corrido.
- **Coral Soft** (#FFF1ED): fundos de destaque suave.
### Neutral
- **Ground** (#F7F8FC): fundo da aplicação.
- **Surface** (#FFFFFF): cartões, painéis, modais, artboards.
- **Surface 2** (#F1F3F9): áreas agrupadas, cabeçalhos de tabela, thumbnails.
- **Ink** (#172033): texto principal.
- **Ink Muted** (#6B7280): texto secundário, metadados.
- **Border** (#E5E7EB) / **Rule** (#E8EBF4): bordas de componente / linhas do pautado.
- **OK/Warn/Bad** (#10B981 / #D97706 / #EF4444): feedback de estado.
- **Dark family**: ground #12141A, surface #1A1D26, surface-2 #222633, ink #F2F4F8, primary #8B8BF9, accent #FF8566.
### Named Rules
**The Two-Volt Rule.** Indigo trabalha, coral aponta. Um ecrã nunca tem mais de um foco coral; se o coral aparece duas vezes, uma delas está errada.

**The Ground Rule.** O chão #F7F8FC é sempre visível entre cartões — cartões nunca se tocam nem partilham borda sem separação de chão.

## Typography
**Display / Body / Label Font:** Archivo (variável, wght via next/font/google) — grotesca de alto contraste com figuras tabulares; display pesado e apertado, UI em medium, números sempre tabulares.
### Hierarchy
- **Display** (800, 3.5rem, lh 1.05, tracking -0.025em): hero do landing e títulos de boas-vindas.
- **Headline** (800, 1.875rem, lh 1.15): títulos de página ("Conteúdos", "Calendário").
- **Title** (700, 1rem, lh 1.3): nomes de cartão, cabeçalhos de secção internos.
- **Body** (400, 0.875rem, lh 1.55): parágrafos, legendas de cartão.
- **Label** (800, 0.6875rem, tracking 0.14em, uppercase): etiquetas de campo, carimbos, cabeçalhos de tabela.
- **Numerals**: `font-variant-numeric: tabular-nums` em valores, horas, contagens e preços em Kwanza.

## Layout
Desktop: barra lateral fixa de 11 itens + topbar sticky (pesquisa → conteúdo, Criar novo, seletor de marca, sino, conta). Grelha de conteúdo max-width ampla com padding 40px, ritmo de espaçamento de 8px (gaps 16/24/40). Mobile: drawer lateral + bottom nav de 5 itens; cartões 2 colunas → 4–5 colunas em xl. Editor: `grid-cols-[3.5rem_1fr_18.5rem]` em lg (ferramentas / canvas / painel de abas), empilhado em telas pequenas. Breakpoints Tailwind padrão (sm 640, md 768, lg 1024, xl 1280).

## Elevation & Depth
Sombra ambiente e baixa, nunca dramática: os cartões flutam 1px do chão e sobem no hover.
**Shadow Vocabulary:**
- `--shadow-card`: `0 1px 2px rgb(23 32 51 / 0.05), 0 8px 24px -12px rgb(23 32 51 / 0.12)` — repouso de cartões, painéis, modais.
- `--shadow-lift`: `0 2px 4px rgb(23 32 51 / 0.06), 0 16px 32px -12px rgb(23 32 51 / 0.18)` — hover de cartões clicáveis.
- Dark: `0 1px 2px rgb(0 0 0 / 0.4), 0 8px 24px -12px rgb(0 0 0 / 0.5)`.
**The Layering Rule.** Elevação comunica interatividade, não hierarquia estática: só o que se pode clicar sobe. Estrutura usa borda, não sombra.

## Shapes
Cartões 14px, controlos (botões/inputs) 12px, pills 999px, carimbos 6px com borda 2.5px e rotação -3.5°, previews de artboard 24px, artboards em si sem raio (full-bleed). Formas do canvas: retângulos com raio livre (tipicamente 0 ou pill 70), elipses a 50%. Borda padrão 1px #E5E7EB; foco: outline 2px indigo com offset 2px.

## Components
- **Buttons**: primário (indigo, texto branco, h-40, radius 12, hover indigo-deep), secundário (superfície + borda), fantasma (texto muted → ink), destrutivo (borda/ texto bad, hover preenche bad). Tamanho sm (h-32) para ações inline.
- **Inputs**: h-44, radius 12, borda #E5E7EB, foco borda indigo; labels em Label uppercase acima.
- **Cards**: superfície branca, radius 14, borda 1px, sombra card; variantes `ruled` para blocos de dados e `group` para cartões clicáveis com elevação no hover.
- **Stamp (signature)**: carimbo de estado — borda 2.5px currentColor, radius 6, rotação -3.5°, fundo em 6% da cor; animação `stamp-settle` (rotate -16°/scale 1.9 → -3.5°/1, cubic-bezier(.16,1,.3,1), 420ms) ao mudar de estado.
- **Chips/Pills**: filtros de categoria e estado; ativo = fundo indigo texto branco; inativo = borda + superfície.
- **EmptyState**: borda tracejada, título + texto + ação primária — sempre com próximo passo.
- **Navigation**: sidebar com item ativo em indigo; bottom nav mobile de 5; topbar com sino (popover de notificações) e menu de conta (tema claro/escuro).
- **CanvasRenderer**: documento JSON → DOM com container queries (cqw/%), sem JS; usado em galeria, calendário, feed e editor com a mesma gramática em qualquer tamanho.
- **Toast**: feedback efémero de ações (guardar, exportar, copiar).

## Do's and Don'ts
### Do:
- **Do** usar pautado (32px) só em superfícies de dados — calendário, estatísticas, contadores.
- **Do** representar estados com o carimbo e a animação `stamp-settle`.
- **Do** manter numerais tabulares em valores, horas e preços em Kwanza.
- **Do** manter indigo como única cor de trabalho e coral como único pontual (Two-Volt).
- **Do** dar a cada estado vazio um título, uma explicação e uma ação.
- **Do** respeitar `prefers-reduced-motion` (animações desligadas).
### Don't:
- **Don't** usar gradientes roxo-azul, Inter ou estruturas de cartão-acima-do-heading.
- **Don't** pautar fundos decorativos nem superfícies sem dados.
- **Don't** colocar dois focos coral no mesmo ecrã.
- **Don't** inventar pesos de sombra novos — só `--shadow-card` e `--shadow-lift`.
- **Don't** alterar o artboard para o modo escuro: o canvas é sempre o chão real da publicação.
- **Don't** expor dados internos de direção/seed em labels visíveis ao utilizador.
