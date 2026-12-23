# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

delegated: Next.js (App Router) + TypeScript + Tailwind CSS, Supabase (Auth, Postgres, Storage) — user required Supabase; Vercel is connected for deployment.

## Users

Pequenas empresas, lojas online, restaurantes e cafés, profissionais liberais, influenciadores, criadores de conteúdo, agências de marketing, freelancers, gestores de redes sociais, equipas de comunicação, negócios locais e marcas pessoais — especialmente no mercado lusófono (Angola). A interface deve ser simples para iniciantes e poderosa para profissionais.

## Product Purpose

Plataforma tipo Canva + gestor de redes sociais + biblioteca de templates para criar, editar, organizar, pré-visualizar e preparar publicações para Instagram, Facebook e outras plataformas. Reduz o tempo necessário para criar publicações visualmente consistente. O sucesso é: utilizador entra → escolhe formato → escolhe template → edita → guarda rascunho → exporta/agenda → vê no calendário, sem passos desnecessários.

## Positioning

Não é apenas um gerador automático de textos: a experiência visual e simples de templates editáveis é o mecanismo central — biblioteca de templates + editor visual + organização por marcas/clientes/projetos + planeamento, tudo num só sítio.

## Operating Context

Fluxo principal: dashboard → Criar publicação → escolher Instagram/Facebook → formato → categoria → template → editar texto/imagens/logótipo → aplicar Brand Kit → pré-visualizar → legenda e hashtags → rascunho → exportar ou agendar → ver no calendário. Publicação direta nas redes sociais é funcionalidade futura (integrações oficiais); na v1: exportação, download, copiar legenda/hashtags, planeamento, lembretes.

## Capabilities and Constraints

- Formatos: IG quadrada 1080×1080, vertical 1080×1350, story, reel cover, carrossel, anúncio; Facebook publicação, capa, foto de perfil, story, evento, anúncio, banner; arquitetura preparada para TikTok, LinkedIn, Pinterest, YouTube, WhatsApp, etc.; tamanho personalizado.
- Templates por categoria (promoções, novidades, eventos, frases, produtos, menus, imobiliário, fitness, beleza, moda, restauração, turismo, finanças, tecnologia, marca pessoal, recrutamento…), com favoritos, grátis/premium, filtros.
- Editor visual: canvas, ferramentas (texto, imagem, formas, ícones, logótipo, QR), propriedades de texto completo, ajustes de imagem, camadas, alinhamento, desfazer/refazer, zoom, histórico.
- Redimensionamento automático "Adaptar formato" entre formatos.
- Carrosséis com páginas (adicionar/duplicar/reordenar, exportar ZIP/PDF).
- Calendário e planeamento (mensal/semanal/lista, estados: rascunho, em revisão, aprovada, agendada, publicada, arquivada, rejeitada).
- Pré-visualização de feed (grelha IG, perfil simulado, stories, Facebook).
- Brand Kit por marca (logótos, cores, fontes, regras) com botão "Aplicar identidade da marca".
- Biblioteca de ficheiros (upload drag&drop, pastas, pesquisa, favoritos).
- Projetos/clientes com membros, publicações, templates, calendário, ficheiros.
- Colaboração e aprovação preparadas (convites, permissões, comentários; tipos: proprietário, administrador, editor, revisor, cliente, leitor).
- Exportação PNG/JPG/PDF/ZIP, qualidade, dimensão original/otimizada, copiar legenda/hashtags/alt.
- Pesquisa global e filtros (categoria, rede, formato, estado, data, marca, projeto, criador, favoritos, grátis/premium).
- Autenticação (registo, login, recuperação, verificação de email) + onboarding curto que cria espaço de trabalho inicial.
- Estrutura de planos preparada (gratuito / profissional / equipa) sem pagamentos reais na v1.
- Assistente inteligente opcional (sugestões de títulos, CTAs, hashtags, tom) — nunca substitui o editor manual; Fase 3.
- Guardado automático, estados completos de interface, notificações discretas.
- Responsivo (desktop editor completo; mobile edição básica simplificada) e acessibilidade (contraste, teclado, labels, foco, alt, alvos de toque, erros claros, leitores de ecrã, não depender só de cor).
- Idioma da interface: português.
- Modo claro e modo escuro.
- Fase 1 (MVP) primeiro: autenticação, dashboard, templates, criação, editor básico (texto/imagens/cores/logótipo), projetos, rascunhos, exportação, biblioteca de ficheiros. Fase 2: calendário, Brand Kit, carrosséis, feed preview, legendas/hashtags, adaptação de formato, favoritos, pesquisa avançada. Fase 3: colaboração, aprovações, integrações, agendamento, analytics, assistente, planos pagos.

## Brand Commitments

- Nome: **AngoSocial** (confirmado pelo utilizador).
- Logótipo: criar em SVG (pedido explícito do utilizador).
- Direção visual fixada pelo briefing (binding): fundo #F7F8FC, superfície de cartões #FFFFFF, cor primária roxo/azul/azul-púrpura, cor de destaque coral/rosa/laranja, texto principal #172033, texto secundário #6B7280, bordas #E5E7EB, estados verde/amarelo/vermelho; SaaS profissional, limpo, muito espaço em branco, cartões com cantos arredondados, tipografia moderna e legível, ícones simples, microinterações suaves, navegação intuitiva, aspeto premium sem complexidade excessiva.
- Tom: profissional, acessível, direto.

## Evidence on Hand

Greenfield: sem clientes, testemunhos, preços, métricas ou casos reais. Qualquer dado de demonstração é sintético e deve ser rotulado como tal. Não fabricar claims comerciais.

## Product Principles

1. Clareza e facilidade de utilização antes de complexidade.
2. Velocidade de criação: fluxo visual, poucos passos, guardado automático.
3. Consistência visual da marca em todos os conteúdos.
4. Qualidade visual no editor — a boa experiência do editor é o produto.
5. Organização (marcas, projetos, clientes) e escalabilidade, preparada para futuras integrações.

## Accessibility & Inclusion

Contraste adequado; navegação por teclado; labels em campos; estados de foco visíveis; textos alternativos; tamanhos de toque adequados; mensagens de erro claras; compatibilidade com leitores de ecrã; nunca comunicar estados apenas pela cor.
