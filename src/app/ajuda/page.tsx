"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

function norm(s: string) {
  return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/stories/g, "story");
}

type Article = { id: string; q: string; a: string };

const CATEGORIES: { title: string; icon: string; articles: Article[] }[] = [
  {
    title: "Primeiros passos",
    icon: "1",
    articles: [
      {
        id: "conta-onboarding",
        q: "Criar conta e completar o onboarding",
        a: "Em «Criar conta» preenches o teu nome, email e palavra-passe. Depois de confirmares o email, concluis o onboarding para configurar a tua área de trabalho. Se já tens conta, inicia sessão com as tuas credenciais.",
      },
      {
        id: "primeira-marca",
        q: "Adicionar a tua primeira marca",
        a: "Vai a «Marcas» → «Nova marca». Define nome, slogan e as três cores (primária, secundária, destaque) com os seletores de cor. Essas cores ficam disponíveis em todos os templates e no botão «Aplicar identidade» do editor.",
      },
      {
        id: "explorar-templates",
        q: "Explorar a biblioteca de templates",
        a: "A galeria em «Templates» é pública: podes ver, pesquisar e filtrar por categoria sem conta. Para editar, guardar favoritos ou exportar, cria conta — o botão «Usar template» leva-te ao registo quando não há sessão.",
      },
      {
        id: "formatos",
        q: "Qual é o tamanho ideal para cada rede?",
        a: "Instagram: quadrado 1080×1080, vertical 1080×1350 (maior alcance), story/reel 1080×1920. Facebook: publicação 1200×630, capa 820×312, evento 1920×1000. O seletor em «Criar publicação» já traz todos estes formatos com as medidas certas.",
      },
    ],
  },
  {
    title: "Editor",
    icon: "2",
    articles: [
      {
        id: "editor-texto-formas",
        q: "Adicionar texto, formas e imagens",
        a: "Na barra de ferramentas à esquerda: «Texto» cria um bloco editável, «Retângulo» e «Elipse» criam formas, «Imagem» abre o ficheiro do teu computador e «Logótipo» insere o nome da marca já formatado. Arrasta para posicionar e usa as alças para redimensionar.",
      },
      {
        id: "brand-kit",
        q: "Aplicar as cores da marca a qualquer template",
        a: "Com nada selecionado, o painel de Propriedades mostra o Brand Kit — «Aplicar identidade» substitui as cores do template pelas cores da tua marca de uma vez.",
      },
      {
        id: "area-segura",
        q: "Usar a grelha de segurança e a área segura",
        a: "Ativa «Guias» no painel de Propriedades: a área segura mostra onde os botões do Instagram podem cobrir o teu conteúdo e a grelha de terços ajuda a alinhar. Avisos de «fora dos limites» e «texto a transbordar» aparecem no topo do painel antes de exportares.",
      },
      {
        id: "atalhos",
        q: "Desfazer, refazer e atalhos de teclado",
        a: "Ctrl+Z desfaz, Ctrl+Shift+Z (ou Ctrl+Y) refaz, Delete aplica o elemento selecionado, Esc desseleciona. O estado de gravação («A guardar… / Guardado ✓») está sempre visível na barra superior — o autoguardado dispara 1 segundo depois de parares de editar.",
      },
      {
        id: "qr",
        q: "Adicionar um código QR",
        a: "Clica no ícone QR na barra de ferramentas, cola o link (menu, catálogo, WhatsApp) e confirma. O QR entra no canvas como imagem e é incluído na exportação PNG/JPG.",
      },
      {
        id: "ajustes-imagem",
        q: "Ajustar brilho, contraste e saturação",
        a: "Seleciona a imagem e usa os filtros prontos (Preto e branco, Sépia, Quente, Frio, Contraste alto, Suave) ou desliza Brilho/Contraste/Saturação/Sépia/Preto e branco/Tonalidade no painel de Propriedades. Tudo o que vês na prévia sai igual na exportação — «Repor ajustes» volta ao original.",
      },
      {
        id: "efeitos-texto",
        q: "Fontes, sombras e contornos no texto",
        a: "Com um texto selecionado escolhes a família na biblioteca de fontes (cada opção mostra o nome já na própria letra), o peso, o itálico e as maiúsculas. Em «Sombra» ajustas deslocamento X/Y, desfoque e cor; em «Contorno» a espessura e a cor. Ambos podem ser removidos com um clique.",
      },
      {
        id: "paletas",
        q: "Gerar paletas de cor",
        a: "No ícone de paletas da barra de ferramentas escolhes uma cor base e uma harmonia (Monocromático, Análogo, Complementar, Tríade, Tétrade, Pastel, Escuro). Cada cor tem o código HEX e o RGB — basta clicar para copiar. Podes aplicar a cor como fundo, inserir as amostras no canvas ou guardar a paleta na marca activa.",
      },
      {
        id: "imagem-cortar",
        q: "Cortar, redimensionar e remover fundos",
        a: "Seleciona a imagem: os atalhos 1:1, 4:5, 16:9 e 3:2 recortam para o formato escolhido, o Zoom do enquadramento aproxima a imagem até 300% e o Ponto focal (grelha 3×3) decide que zona fica visível. «Remover fundo» funciona bem em fundos lisos: analisa os cantos, apaga o fundo ligado à moldura e suaviza a orla, devolvendo um PNG transparente.",
      },
      {
        id: "projeto-json",
        q: "Os meus projectos ficam guardados como dados?",
        a: "Sim. Cada projecto é guardado como estrutura JSON (posts.canvas + posts.pages) com todos os textos, formas, imagens, cores e efeitos em separado — nunca apenas como imagem. Ao reabrir, cada elemento continua editável. Em «Descarregar» tens também «Projeto editável (.json)» para levar a estrutura completa contigo.",
      },
    ],
  },
  {
    title: "Ferramentas de conteúdo",
    icon: "4",
    articles: [
      {
        id: "ferramentas-hub",
        q: "Onde estão as ferramentas de conteúdo?",
        a: "No menu lateral, em «Ferramentas», ou na página «Criar qualquer coisa»: analisador, gerador de legendas, criador de carrosséis, criador de infográficos, redimensionamento inteligente e gerador de paletas. Escolhes primeiro a publicação de trabalho e cada cartão abre a ferramenta dentro do editor, já com o projecto carregado. As mesmas ferramentas também estão na barra do editor.",
      },
      {
        id: "analisador",
        q: "O que avalia o analisador de conteúdo?",
        a: "Contraste entre texto e fundo (norma WCAG), elementos a sair do canvas, texto encostado às margens de segurança, tamanho de letra demasiado pequeno para o feed, blocos de texto sobrepostos, densidade de elementos por página, molduras de imagem vazias e ampliações que pixelizam. Na legenda verifica comprimento, chamada à acção, número de hashtags e texto alternativo. Dá uma pontuação de 0 a 100, lista os problemas por gravidade e tem «Corrigir automaticamente» para reposicionar elementos e aumentar textos pequenos.",
      },
      {
        id: "legendas",
        q: "Como funciona o gerador de legendas?",
        a: "Escolhes o tema, o objectivo (vender, informar, inspirar, promoção ou evento), o tom (directo, próximo ou profissional), a praça (Luanda, Benguela, Huambo…), o público e uma oferta opcional. Saem três propostas — directa, com história e em lista — cada uma com chamada à acção e hashtags locais. Podes copiar ou carregar em «Usar» para aplicar a legenda e as hashtags ao post.",
      },
      {
        id: "carrossel-criador",
        q: "Criar um carrossel a partir de um tema",
        a: "Em «Criador de carrosséis» escreves o tema, o público e o número de páginas (2 a 10) e escolhes a estrutura: dicas, passo a passo, vendas ou apresentação. O editor gera capa, páginas numeradas e fecho com chamada, já com as cores da marca, e podes substituir as páginas existentes ou acrescentar ao fim. Depois editas cada slide como qualquer outro elemento.",
      },
      {
        id: "infograficos",
        q: "Transformar números num infográfico",
        a: "No «Criador de infográficos» escreves o título, o subtítulo e até seis pares de rótulo/valor, e escolhes barras, colunas ou números grandes. Os blocos entram no canvas como elementos separados — podes mudar cores, tamanhos e textos um a um, ou usar o analisador para confirmar o contraste.",
      },
      {
        id: "redimensionar",
        q: "Adaptar a mesma peça a outros formatos",
        a: "Em «Redimensionamento inteligente» escolhes os formatos de destino (quadrado, vertical, story, publicação de Facebook, capa, evento). Posições e tamanhos são convertidos em percentagem, a tipografia segue a escala mais pequena para não transbordar e a imagem mantém o corte com ponto focal. É criada uma cópia por formato em «Meus conteúdos» — o original nunca é alterado.",
      },
      {
        id: "criar-qualquer-coisa",
        q: "Criar qualquer coisa: flyer, currículo, convite…",
        a: "Em «Criar qualquer coisa» escolhes o que queres produzir: publicação (1080×1080), flyer A4 (1240×1754), currículo A4 com coluna lateral, convite (1080×1350), catálogo de três páginas ou apresentação 16:9 (1920×1080). Indicando o título e a marca, o editor abre com as dimensões, os blocos e as ferramentas adequadas já montados. Na mesma página, mais abaixo, estão as seis ferramentas de conteúdo: escolhes a publicação de trabalho (a peça recém-criada fica já seleccionada) e a ferramenta abre no editor.",
      },
    ],
  },
  {
    title: "Publicação",
    icon: "3",
    articles: [
      {
        id: "legendas-hashtags",
        q: "Escrever legendas e hashtags que funcionam",
        a: "Na aba «Legenda» do editor escreves a legenda, as hashtags separadas por espaços, o texto alternativo (acessibilidade) e o primeiro comentário. «Copiar legenda» e «Copiar hashtags» ficam no topo para colares na app oficial.",
      },
      {
        id: "agendar",
        q: "Agendar publicações no calendário",
        a: "No editor, define data e hora em «Agendamento» e muda o estado para «Agendada». A publicação aparece no Calendário no dia e hora marcados — toca no dia para ver o detalhe com a miniatura.",
      },
      {
        id: "aprovacao",
        q: "Aprovar ou rejeitar na fila da equipa",
        a: "Em «Equipa», a fila mostra as publicações em revisão. «Aprovar» aceita com comentário opcional; «Rejeitar» exige um comentário que a equipa vê. As decisões ficam registadas em «Decididas recentes» com o comentário visível.",
      },
      {
        id: "exportar",
        q: "Exportar PNG/JPG no formato certo",
        a: "No editor, «Exportar» → PNG (qualidade máxima, texto nítido) ou JPG (mais leve para redes). A exportação usa o tamanho exato do formato escolhido (1080×1080, 1080×1350…) com as fontes já carregadas — sem bordes de surpresa.",
      },
    ],
  },
  {
    title: "AngoSocial AI",
    icon: "4",
    articles: [
      {
        id: "ai-o-que-faz",
        q: "O que é a AngoSocial AI e o que consigo gerar",
        a: "Em «AngoSocial AI» tens 11 tarefas: publicações, legendas, hashtags, carrosséis, ideias de conteúdo, campanhas, reescrever textos, títulos, calendário editorial, combinações de cores e análise de conteúdo. Escolhes a tarefa, escreves o tema e indicas marca, praça, objectivo e tom. O resultado mostra sempre de onde veio.",
      },
      {
        id: "ai-motores",
        q: "IA com chaves vs. motor local",
        a: "O AngoSocial tem dois motores. O motor local funciona sempre (regras de copywriting e de design do próprio AngoSocial) e não precisa de chaves. A IA externa só aparece quando um administrador adiciona OPENROUTER_API_KEY, GEMINI_API_KEY ou GROQ_API_KEY nos secrets do Supabase — e usa exclusivamente modelos gratuitos da lista aprovada. Se não houver chaves, a app diz isso claramente e usa o motor local; nunca mostra resultados simulados como se fossem de IA.",
      },
      {
        id: "ai-editor",
        q: "Usar a IA dentro do editor",
        a: "No editor, a barra lateral tem «AngoSocial AI». Podes inserir texto novo, reescrever o texto seleccionado (só depois de confirmares), aplicar legendas, copiar hashtags e aplicar uma cor de fundo a partir de uma paleta sugerida. Nenhum elemento existente é substituído sem a tua confirmação.",
      },
      {
        id: "ai-calendario",
        q: "Aprovar o calendário sugerido",
        a: "Na tarefa «Calendário editorial» a IA (ou o motor local) propõe 7 dias com categoria, título e legenda. Nada é criado até clicares em «Aprovar e criar 7 rascunhos» — só então nascem 7 rascunhos agendados que podes editar no calendário.",
      },
      {
        id: "ai-fornecedores",
        q: "Gestor de Fornecedores IA (administração)",
        a: "Em AngoSocial AI → Administração → «Gestor de Fornecedores IA» podes ligar/desligar cada API, definir o fornecedor principal e a ordem de fallback, editar os modelos permitidos, remover fornecedores, testar a ligação, ver pedidos/consumo/latência e definir os limites globais. As alterações são gravadas por funções SQL que verificam o papel admin — um utilizador comum recebe «sem permissão». Existem adaptadores para Groq, OpenRouter, Gemini, Mistral e Cerebras — os três primeiros são os únicos com chave activa por agora; Mistral e Cerebras ficam ligados no momento em que colares as chaves MISTRAL_API_KEY / CEREBRAS_API_KEY nos secrets. Um fornecedor fora desta lista exige código novo no gateway.",
      },
      {
        id: "imagem-ferramentas",
        q: "Remover fundo, redimensionar e melhorar imagens",
        a: "Dentro do editor, na barra de ferramentas, abre «Imagem: fundo, formatos, nitidez e variações». «Remover fundo» usa o modelo MODNet (licença Apache-2.0) que corre no teu navegador — sem chave, sem quota e a foto não sai do dispositivo; se o modelo não carregar, cai no recorte por cor a partir das bordas (ajusta a tolerância). Podes também recortar para os formatos das redes, aumentar a nitidez, gerar nove variações com a cor da marca, substituir a imagem seleccionada ou inseri-la como novo elemento. A página «Imagem» continua a existir para trabalhar um ficheiro isolado e guardar na Biblioteca. Nada disto gasta pedidos de IA.",
      },
      {
        id: "concorrentes",
        q: "Análise de concorrência",
        a: "Em «Concorrentes» registas os perfis que a tua audiência também segue: canal, handle, sector, formatos usados, forças e fraquezas. A app compara esses registos com os números reais do teu conteúdo (formatos, publicadas, agendadas, hashtags) e mostra lacunas e oportunidades. Podes importar dados públicos do Instagram e do Facebook (ver o artigo «Importar Instagram e Facebook») e, com um token da Meta, ler métricas oficiais; quando a rede bloqueia, preenches à mão e a análise indica a origem dos números.",
      },
      {
        id: "redes-importar",
        q: "Importar Instagram e Facebook para a análise de concorrência",
        a: "Na «Análise de concorrência» há um painel «Importar do Instagram / Facebook». Colas o link do perfil e a app tenta ler a página pública (nome, bio, seguidores) através da Edge Function social-import. O Instagram e o Facebook fecham quase sempre esta porta a pedidos sem sessão — nesse caso vês a razão exacta e preenches à mão os números que observas; o snapshot fica guardado com o método (meta-tags, graph ou manual) e a data. A análise com IA passa a incluir esses snapshots e as publicações importadas, sem inventar métricas.",
      },
      {
        id: "ligacoes-redes",
        q: "Ligações: token da Meta, métricas reais e o que ainda não é possível",
        a: "Em «Ligações» escolhes «Ligar com a Meta» e autorizas as contas profissionais do Instagram que partilhaste com a aplicação pelo Unified Login. Este fluxo não exige uma Página do Facebook. Os tokens são guardados no servidor e a app consulta apenas os activos autorizados. O acesso de clientes externos depende da aprovação e dos níveis de acesso exigidos pela Meta. A publicação automática não está disponível nesta versão.",
      },
      {
        id: "ideias",
        q: "Gerador de ideias",
        a: "Em «Ideias» escolhes tema, marca e praça e recebes ideias em quatro grupos: temas, formatos, tendências e datas angolanas (4 de Abril, 11 de Novembro, volta às aulas, época das chuvas) e perguntas para a audiência. «Outras ideias» combina de forma diferente; «Com IA» pede sugestões ao fornecedor activo. Selecciona as que gostas e cria rascunhos num clique.",
      },
      {
        id: "ai-limites",
        q: "Limites e privacidade da IA",
        a: "Cada conta tem um limite diário de pedidos (40 por omissão, com limite mensal de 600) para evitar abusos e custos. Só administradores alteram os limites. As chamadas passam por uma Edge Function no Supabase: as chaves ficam no servidor, a sessão é validada em cada pedido e cada utilização fica registada (funcionalidade, fornecedor, modelo, data, estado) no teu histórico.",
      },
    ],
  },
  {
    title: "Conta e plano",
    icon: "5",
    articles: [
      {
        id: "tema",
        q: "Alterar tema claro/escuro",
        a: "Menu da conta (canto superior direito) → Claro/Escuro, ou em «Definições» → Aparência. A preferência fica guardada no dispositivo. O canvas da publicação mantém sempre o fundo real do post, claro ou escuro, como na app oficial.",
      },
      {
        id: "equipa-convites",
        q: "Convidar membros da equipa",
        a: "Em «Equipa» → «Convidar», escreve o email, escolhe o papel (Editor, Revisor, Administrador, Espectador) e opcionalmente um projeto. Cada papel tem permissões diferentes — a lista está logo abaixo na mesma página.",
      },
      {
        id: "palavra-passe",
        q: "Esqueci-me da palavra-passe",
        a: "Na página de entrada, clica em «Esqueceste-te da palavra-passe?», escreve o email e recebe um link de redefinição (válido durante 1 hora). Também podes mudar a palavra-passe dentro da app se já estás com sessão aberta.",
      },
      {
        id: "ficheiros",
        q: "Transferir dados e exportações",
        a: "Em «Ficheiros» tens a biblioteca com pastas (Marcas, Campanha, Exportações) — envia ficheiros por arrastar-e-soltar e descarrega-os com o botão de download. As exportações do editor descarregam diretamente para o teu computador.",
      },
    ],
  },
];

const POPULAR: { label: string; id: string }[] = [
  { label: "Qual é o tamanho ideal para cada rede?", id: "formatos" },
  { label: "Como pôr o logo nos templates?", id: "brand-kit" },
  { label: "Porque é que a minha exportação ficou com bordes?", id: "exportar" },
  { label: "Como faço login sem conta?", id: "conta-onboarding" },
];

export default function AjudaPage() {
  const [query, setQuery] = useState("");
  const tokens = norm(query).split(/\s+/).filter(Boolean);
  const filteredCats = useMemo(() => {
    if (!tokens.length) return CATEGORIES;
    return CATEGORIES.map((c) => ({
      ...c,
      articles: c.articles.filter((a) => {
        const hay = norm(`${a.q} ${a.a}`);
        return tokens.some((t) => hay.includes(t) || hay.includes(t.replace(/s$/, "")));
      }),
    })).filter((c) => c.articles.length > 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);
  const hits = filteredCats.reduce((n, c) => n + c.articles.length, 0);

  return (
    <div className="mx-auto max-w-4xl px-5 py-16">
      <nav className="mb-10 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 font-extrabold">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.svg" alt="" className="w-8 h-8" />
          AngoSocial
        </Link>
        <Link href="/login" className="text-sm font-bold text-muted-foreground hover:text-foreground">
          ← Voltar à app
        </Link>
      </nav>

      <header className="mb-10 text-center">
        <h1 className="display text-4xl font-extrabold sm:text-5xl">Como podemos ajudar?</h1>
        <p className="mx-auto mt-3 max-w-lg text-muted-foreground">
          Respostas curtas para cada passo — do primeiro template à exportação final.
        </p>
        <div className="mx-auto mt-6 flex max-w-md items-center gap-2 rounded-xl border border-border bg-card px-4 py-3 shadow-[var(--shadow-card)]">
          <span aria-hidden className="text-muted-foreground">⌕</span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Procura por palavras-chave (ex.: exportar, agendar)…"
            aria-label="Pesquisar na ajuda"
            className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
          {query && (
            <button
              type="button"
              aria-label="Limpar pesquisa"
              onClick={() => setQuery("")}
              className="shrink-0 rounded-full border border-border px-2 py-0.5 text-[11px] font-bold text-muted-foreground transition hover:border-primary hover:text-foreground"
            >
              Limpar
            </button>
          )}
        </div>
      </header>

      {query && (
        <p className="mb-6 text-center text-sm font-semibold text-muted-foreground" role="status">
          {hits === 0
            ? <>Nada encontrado para “{query}”.</>
            : <>{hits} {hits === 1 ? "artigo encontrado" : "artigos encontrados"} para “{query}”</>}
        </p>
      )}

      {query && filteredCats.length === 0 && (
        <div className="card p-6 text-center">
          <p className="text-sm text-muted-foreground">
            Nenhum artigo corresponde a “{query}”. Tenta outra palavra (ex.: “exportar”, “formatos”, “conta”).
          </p>
          <button
            type="button"
            onClick={() => setQuery("")}
            className="mt-4 rounded-xl border border-border bg-card px-4 py-2 text-sm font-bold transition hover:border-primary"
          >
            Limpar pesquisa
          </button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {filteredCats.map((c) => (
          <section key={c.title} className="card p-5">
            <h2 className="mb-3 flex items-center gap-2.5 text-base font-extrabold">
              <span className="tnum grid h-8 w-8 place-items-center rounded-lg bg-primary/10 text-sm font-black text-primary">
                {c.icon}
              </span>
              {c.title}
            </h2>
            <ul className="space-y-2">
              {c.articles.map((a) => (
                <li key={a.id}>
                  <details id={a.id} key={`${a.id}-${query ? "f" : "s"}`} open={tokens.length > 0} className="group rounded-lg border border-border/70 px-3 py-2.5 open:border-primary/40">
                    <summary className="group-open:text-primary cursor-pointer list-none text-sm font-semibold text-muted-foreground transition hover:text-foreground">
                      <span aria-hidden className="mr-2 inline-block text-primary transition-transform group-open:rotate-90">▸</span>
                      {a.q}
                    </summary>
                    <p className="mt-2 pl-6 text-sm leading-relaxed text-muted-foreground">{a.a}</p>
                  </details>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      {!query && (
      <section className="mt-10">
        <h2 className="mb-4 text-lg font-extrabold">Mais procurados</h2>
        <div className="flex flex-wrap gap-2">
          {POPULAR.map((p) => (
            <a
              key={p.id}
              href={`#${p.id}`}
              className="rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold text-muted-foreground transition hover:border-primary hover:text-foreground"
            >
              {p.label}
            </a>
          ))}
        </div>
      </section>
      )}

      <section className="card mt-10 p-6">
        <h2 className="text-lg font-extrabold">Não encontraste a resposta?</h2>
        <p className="text-sm text-muted-foreground">O canal de suporte directo ainda não está configurado. Podes continuar a consultar estes artigos; não apresentamos um contacto que não esteja confirmado.</p>
      </section>
    </div>
  );
}
