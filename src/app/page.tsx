import Link from "next/link";
import { Button, Stamp } from "@/components/ui";
import { CanvasRenderer } from "@/components/CanvasRenderer";
import { Reveal } from "@/components/Reveal";
import { BRAND_POST, HERO_POST } from "@/lib/landing-data";
import { TemplatesShowcase } from "@/components/TemplatesShowcase";
import {
  IconArrowRight,
  IconCalendar,
  IconCheck,
  IconImage,
  IconLayers,
  IconSquare,
  IconStar,
  IconType,
  IconVerified,
} from "@/components/icons";

const STEPS = [
  { n: "01", title: "Escolhe o formato", desc: "Quadrada, vertical, story, carrossel, capa de Facebook — com as medidas certas de cada rede." },
  { n: "02", title: "Escolhe um template", desc: "Biblioteca por categoria: promoções, menus, eventos, frases, imobiliário, fitness e mais." },
  { n: "03", title: "Edita o essencial", desc: "Textos, cores, imagens e logótipo num editor visual arrastar-e-largar." },
  { n: "04", title: "Aplica a tua marca", desc: "Brand Kit: cores, fontes e logótipo aplicados num clique a qualquer design." },
  { n: "05", title: "Exporta ou agenda", desc: "PNG, JPG ou PDF — ou marca a data no calendário e vê tudo no feed." },
];

const FAQ = [
  {
    q: "Preciso de saber usar programas de design?",
    a: "Não. Escolhes um template, trocas o texto e as imagens, e exportas. Tudo pensado para quem nunca abriu um editor profissional — e com ferramentas suficientes para quem faz disto o dia a dia.",
  },
  {
    q: "A publicação vai direto para o Instagram e Facebook?",
    a: "Nesta versão exportas a publicação e a legenda prontas a colar, e planeias a data no calendário. A publicação automática chega numa próxima fase, com integrações oficiais.",
  },
  {
    q: "Os meus conteúdos são privados?",
    a: "Os dados das áreas privadas são associados à conta autenticada. Consulta a Política de Privacidade para saber como são tratados.",
  },
  {
    q: "Posso usar as minhas cores e o meu logótipo?",
    a: "Sim — cria o Brand Kit da tua marca com cores, fontes, logótipo e regras, e aplica-o a qualquer design com um clique.",
  },
  {
    q: "Quanto custa?",
    a: "A subscrição e os pagamentos ainda não estão disponíveis. Não existem planos pagos activos neste momento.",
  },
];

function LedgerRow({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`border-b border-border last:border-b-0 ${className ?? ""}`}>
      {children}
    </div>
  );
}

export default function LandingPage() {
  return (
    <div className="min-h-dvh bg-bg text-ink">
      {/* ——— nav ——— */}
      <header className="sticky top-0 z-50 bg-bg/85 border-b border-border/80 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-5 h-16 flex items-center justify-between gap-6">
          <Link href="/" className="flex items-center gap-2.5 font-extrabold text-[17px] display shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.svg" alt="" className="w-8 h-8" />
            AngoSocial
          </Link>
          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-ink-2">
            <Link href="/templates" className="hover:text-ink transition-colors">Templates</Link>
            <Link href="/planos" className="hover:text-ink transition-colors">Planos</Link>
            <Link href="/ajuda" className="hover:text-ink transition-colors">Ajuda</Link>
          </nav>
          <div className="flex items-center gap-1 sm:gap-2.5 shrink-0">
            <Button href="/login" variant="ghost" size="sm">Entrar</Button>
            <Button href="/registo" size="sm" className="px-2.5 sm:px-3.5"><span className="sm:hidden">Começar</span><span className="hidden sm:inline">Começar gratuitamente</span></Button>
          </div>
        </div>
      </header>

      {/* ——— hero: a folha de razão ——— */}
      <section className="ruled border-b border-border">
        <div className="mx-auto max-w-6xl px-5 py-12 md:py-20">
          <div className="card overflow-hidden">
            <div className="grid md:grid-cols-[1.1fr_0.9fr]">
              <div className="p-7 md:p-11 md:border-r border-border">
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.18em] text-ink-2 tnum">
                  <span>Pré-visualização ilustrativa</span>
                  <span>Dezembro 2026</span>
                </div>
                <h1 className="display mt-6 text-[2.1rem] leading-[1.05] sm:text-5xl lg:text-[3.6rem] font-extrabold">
                  Cria publicações profissionais para as tuas redes sociais em minutos.
                </h1>
                <p className="mt-5 text-base sm:text-lg text-ink-2 max-w-[54ch] leading-relaxed">
                  Templates editáveis, organização de conteúdos e ferramentas
                  inteligentes para criares uma presença digital consistente.
                </p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Button href="/registo" size="lg">Começar gratuitamente</Button>
                  <Button href="/templates" size="lg" variant="secondary">
                    Explorar templates
                  </Button>
                </div>
                <p className="mt-6 text-xs text-ink-2">
                  Grátis para começar · Sem cartão · ~1 minuto para editares qualquer template
                </p>
              </div>

              <div className="p-7 md:p-9 bg-surface-2/50 border-t md:border-t-0 border-border flex flex-col">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-ink-2">
                    Pré-visualização de um design
                  </span>
                  <Stamp status="rascunho" className="stamp-settle" />
                </div>
                <div className="relative mt-4 mx-auto w-full max-w-[320px]">
                  <div aria-hidden className="absolute -inset-5 rounded-full bg-primary/20 blur-2xl" />
                  <span className="absolute -left-3 top-4 z-10 rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] font-bold shadow-[var(--shadow-card)]">
                    Template editável
                  </span>
                  <div className="relative rounded-xl overflow-hidden border border-border shadow-[var(--shadow-card)]">
                    <CanvasRenderer doc={HERO_POST} width={1080} height={1080} priority />
                  </div>
                </div>
                <dl className="mt-5 text-sm">
                  {[
                    ["Formato", "1080 × 1080 · Quadrada"],
                    ["Template", "Promoção de Banca"],
                    ["Marca", "Café Central"],
                    ["Estado", "Rascunho · pronto a exportar"],
                  ].map(([k, v]) => (
                    <LedgerRow key={k}>
                      <div className="flex items-baseline justify-between gap-4 py-2.5">
                        <dt className="text-ink-2">{k}</dt>
                        <dd className="font-semibold tnum text-right">{k === "Marca" ? <span className="inline-flex items-center justify-end gap-1.5">{v}<IconVerified size={17} aria-hidden={false} role="img" aria-label="Marca verificada" /></span> : v}</dd>
                      </div>
                    </LedgerRow>
                  ))}
                </dl>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ——— como funciona: linhas de razão ——— */}
      <section className="mx-auto max-w-6xl px-5 py-16 md:py-24">
        <Reveal>
          <h2 className="display text-3xl md:text-[2.6rem] font-extrabold max-w-2xl">
            Do template ao feed em cinco passos.
          </h2>
          <p className="mt-3 text-ink-2 max-w-xl">
            O fluxo que une lojas, criadores e agências — sem passos a mais.
          </p>
        </Reveal>
        <div className="mt-10 card overflow-hidden">
          {STEPS.map((s, i) => (
            <Reveal key={s.n} delay={i * 60}>
              <LedgerRow>
                <div className="grid sm:grid-cols-[4.5rem_1fr] md:grid-cols-[5rem_16rem_1fr] gap-x-5 gap-y-1 items-baseline px-6 py-5">
                  <span className="tnum font-extrabold text-accent text-lg">{s.n}</span>
                  <h3 className="font-bold">{s.title}</h3>
                  <p className="text-sm text-ink-2 sm:col-start-2 md:col-start-3 md:row-start-1">
                    {s.desc}
                  </p>
                </div>
              </LedgerRow>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ——— galeria de templates ——— */}
      <section className="border-y border-border bg-surface/60">
        <div className="mx-auto max-w-6xl px-5 py-16 md:py-24">
          <Reveal className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="display text-3xl md:text-[2.6rem] font-extrabold max-w-2xl">
                Templates para o dia a dia do teu negócio.
              </h2>
              <p className="mt-3 text-ink-2 max-w-xl">
                Promoções, menus, eventos, frases — categorias para lojas,
                restaurantes, criadores e agências.
              </p>
            </div>
            <Button href="/templates" variant="secondary">
              Ver todos os templates <IconArrowRight width={16} height={16} />
            </Button>
          </Reveal>

          {/* modelos activos da biblioteca real (tabela `templates`) */}
          <TemplatesShowcase />
        </div>
      </section>

      {/* ——— editor: claim + prova ——— */}
      <section className="mx-auto max-w-6xl px-5 py-16 md:py-24 grid lg:grid-cols-[0.9fr_1.1fr] gap-10 lg:gap-14 items-center">
        <Reveal>
          <h2 className="display text-3xl md:text-[2.6rem] font-extrabold">
            Um editor que não te põe a trabalhar contra ele.
          </h2>
          <p className="mt-4 text-ink-2 leading-relaxed">
            Texto, imagem, formas e logótipo sobre um canvas com guias, camadas e
            valores exatos — tudo o que precisas, nada que te atrapalhe.
          </p>
          <ul className="mt-6 space-y-3 text-sm">
            {[
              "Propriedades numéricas de posição e tamanho em qualquer elemento",
              "Aviso de texto fora do formato antes de exportares",
              "Desfazer, refazer e histórico de alterações",
              "Escapa a colar do teu Brand Kit num clique",
            ].map((t) => (
              <li key={t} className="flex gap-2.5 items-start">
                <span className="text-primary mt-0.5 shrink-0">
                  <IconCheck width={17} height={17} />
                </span>
                <span className="text-ink-2">{t}</span>
              </li>
            ))}
          </ul>
          <Button href="/registo" className="mt-7">
            Experimentar o editor
          </Button>
          <p className="mt-3 text-xs text-ink-2">Abre o editor depois de criares a conta gratuita — sem cartão.</p>
        </Reveal>

        <Reveal delay={120}>
          {/* prova: o próprio editor */}
          <div className="relative">
            <div aria-hidden className="absolute -inset-4 rounded-full bg-primary/15 blur-3xl" />
            <div className="card relative overflow-hidden shadow-[var(--shadow-card)]">
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-border bg-surface">
              <div className="flex items-center gap-2 text-xs font-semibold text-ink-2">
                <span className="w-2.5 h-2.5 rounded-full bg-accent" />
                promo-bica.png · 1080 × 1080
              </div>
              <div className="flex gap-1.5">
                <span className="px-2 py-1 rounded-md text-[11px] font-bold bg-primary-soft text-primary">
                  Guardado
                </span>
              </div>
            </div>
            <div className="grid grid-cols-[3rem_1fr_9.5rem]">
              <div className="border-r border-border p-2 flex flex-col items-center gap-1.5 bg-surface">
                {[IconType, IconImage, IconSquare, IconLayers, IconStar].map(
                  (Icon, i) => (
                    <span
                      key={i}
                      className={`w-8 h-8 rounded-lg grid place-items-center ${
                        i === 0
                          ? "bg-primary-soft text-primary"
                          : "text-ink-2 hover:bg-surface-2"
                      }`}
                    >
                      <Icon width={17} height={17} />
                    </span>
                  )
                )}
              </div>
              <div className="bg-surface-2/60 p-5 grid place-items-center min-h-[300px]">
                <div className="w-full max-w-[300px] rounded-lg overflow-hidden border-2 border-primary/40 shadow-[var(--shadow-card)]">
                  <CanvasRenderer doc={HERO_POST} width={1080} height={1080} />
                </div>
              </div>
              <div className="border-l border-border p-3 space-y-3 bg-surface">
                <p className="text-[11px] font-bold uppercase tracking-wider text-ink-2">
                  Texto
                </p>
                <div className="space-y-1.5 text-[11px]">
                  <div className="flex justify-between gap-2">
                    <span className="text-ink-2">Fonte</span>
                    <span className="font-semibold">Archivo 800</span>
                  </div>
                  <div className="flex justify-between gap-2 tnum">
                    <span className="text-ink-2">Tamanho</span>
                    <span className="font-semibold">120 px</span>
                  </div>
                  <div className="flex justify-between gap-2 tnum">
                    <span className="text-ink-2">X / Y</span>
                    <span className="font-semibold">90 / 240</span>
                  </div>
                </div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-ink-2 pt-1">
                  Cor
                </p>
                <div className="flex gap-1.5">
                  {["#4F46E5", "#FF6B4A", "#172033", "#FFFFFF"].map((c) => (
                    <span
                      key={c}
                      className="w-5 h-5 rounded-md border border-border"
                      style={{ background: c }}
                    />
                  ))}
                </div>
                <div className="rounded-md border border-warn/50 bg-warn/10 p-2 text-[11px] leading-snug text-warn font-semibold">
                  Texto a 96% da área segura
                </div>
              </div>
            </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ——— brand kit ——— */}
      <section className="border-y border-border bg-surface/60">
        <div className="mx-auto max-w-6xl px-5 py-16 md:py-24 grid lg:grid-cols-2 gap-10 lg:gap-14 items-center">
          <Reveal className="order-2 lg:order-1">
            <div className="relative">
              <div aria-hidden className="absolute -inset-4 rounded-full bg-accent/15 blur-3xl" />
              <div className="card relative p-6 shadow-[var(--shadow-card)]">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-lg bg-primary grid place-items-center text-white font-extrabold">
                    C
                  </span>
                  <div>
                    <p className="font-bold text-sm">Café Central</p>
                    <p className="text-xs text-ink-2">Brand Kit · 2 cores · 1 logótipo</p>
                  </div>
                </div>
                <span className="stamp text-primary border-primary/60">Aplicado</span>
              </div>
              <div className="flex gap-2 mb-4">
                {["#4F46E5", "#FF6B4A", "#172033", "#FFF7EA"].map((c) => (
                  <span key={c} className="flex-1 h-9 rounded-lg border border-border" style={{ background: c }} />
                ))}
              </div>
              <div className="rounded-xl overflow-hidden border border-border max-w-[300px]">
                <CanvasRenderer doc={BRAND_POST} width={1080} height={1080} />
              </div>
              </div>
            </div>
          </Reveal>
          <Reveal delay={100} className="order-1 lg:order-2">
            <h2 className="display text-3xl md:text-[2.6rem] font-extrabold">
              A tua marca, aplicada em vez de refeita.
            </h2>
            <p className="mt-4 text-ink-2 leading-relaxed">
              Guarda cores, fontes, logótipo e regras uma vez. A partir daí, cada
              publicação nasce com a identidade certa — a mesma em Dezembro e em
              Junho.
            </p>
            <ul className="mt-6 space-y-3 text-sm">
              {[
                "Botão «Aplicar identidade da marca» no editor",
                "Logótipo principal e alternativo prontos a inserir",
                "Várias marcas ou clientes na mesma conta",
              ].map((t) => (
                <li key={t} className="flex gap-2.5 items-start">
                  <span className="text-accent mt-0.5 shrink-0">
                    <IconCheck width={17} height={17} />
                  </span>
                  <span className="text-ink-2">{t}</span>
                </li>
              ))}
            </ul>
            <Button href="/marcas" variant="secondary" className="mt-7">
              Conhecer o Brand Kit
            </Button>
            <p className="mt-3 text-xs text-ink-2">Dentro da app, depois da conta gratuita (sem cartão).</p>
          </Reveal>
        </div>
      </section>

      {/* ——— planeamento ——— */}
      <section className="mx-auto max-w-6xl px-5 py-16 md:py-24 grid lg:grid-cols-2 gap-10 lg:gap-14 items-center">
        <Reveal>
          <h2 className="display text-3xl md:text-[2.6rem] font-extrabold">
            O mês inteiro na mesma folha.
          </h2>
          <p className="mt-4 text-ink-2 leading-relaxed">
            Organiza rascunhos e datas num só calendário. Os estados ajudam-te a distinguir o que está planeado do que já foi publicado.
          </p>
          <p className="mt-2 text-xs text-ink-2">Pré-visualização ilustrativa — não corresponde ao calendário de um cliente.</p>
          <div className="mt-6 flex flex-wrap gap-2">
            {(["rascunho", "em_revisao", "aprovada", "agendada"] as const).map((s) => (
              <Stamp key={s} status={s} />
            ))}
          </div>
          <Button href="/calendario" variant="secondary" className="mt-7">
            <IconCalendar width={16} height={16} /> Ver o calendário
          </Button>
          <p className="mt-3 text-xs text-ink-2">O calendário organiza datas e rascunhos — não publica automaticamente nas redes.</p>
        </Reveal>
        <Reveal delay={100}>
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
              <p className="font-bold text-sm tnum">Dezembro 2026</p>
              <span className="text-xs text-ink-2">Campanha de Fim de Ano</span>
            </div>
            <div className="grid grid-cols-7 text-[11px] font-bold uppercase tracking-wider text-ink-2 border-b border-border">
              {["seg", "ter", "qua", "qui", "sex", "sáb", "dom"].map((d) => (
                <div key={d} className="px-2 py-2 text-center">{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7 text-sm tnum">
              {Array.from({ length: 35 }, (_, i) => {
                const day = i - 2;
                const inMonth = day >= 1 && day <= 31;
                const entries: Record<number, { t: string; c: string }> = {
                  3: { t: "Novidade menu", c: "bg-ok/15 text-ok border-ok/40" },
                  8: { t: "Bica dupla", c: "bg-primary/10 text-primary border-primary/40" },
                  15: { t: "Frase do dia", c: "bg-ink-2/10 text-ink-2 border-ink-2/30" },
                  22: { t: "Bica dupla", c: "bg-primary/10 text-primary border-primary/40" },
                  24: { t: "-20% lançamento", c: "bg-primary/10 text-primary border-primary/40" },
                  27: { t: "Kuduro", c: "bg-accent/10 text-accent border-accent/40" },
                };
                return (
                  <div
                    key={i}
                    className={`min-h-[68px] border-r border-b border-border p-1.5 last:border-r-0 ${
                      inMonth ? "bg-surface" : "bg-surface-2/40 text-ink-2/40"}${day === 23 ? " ring-2 ring-inset ring-primary" : ""}
                    }`}
                  >
                    <span className="text-[11px] font-semibold">{inMonth ? day : ""}</span>
                    {day === 23 && (
                      <span className="ml-1 rounded bg-primary px-1 py-px align-middle text-[9px] font-extrabold text-white">Hoje</span>
                    )}
                    {entries[day] && (
                      <div
                        className={`mt-1 text-[10px] font-bold rounded px-1 py-0.5 border truncate ${
                          entries[day].c
                        }`}
                      >
                        {entries[day].t}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </Reveal>
      </section>

      {/* ——— disponibilidade comercial ——— */}
      <section id="planos" className="border-y border-border bg-surface/60">
        <div className="mx-auto max-w-6xl px-5 py-16 md:py-20">
          <Reveal>
            <h2 className="display text-3xl md:text-[2.6rem] font-extrabold max-w-2xl">
              Experimenta as ferramentas disponíveis.
            </h2>
            <p className="mt-3 max-w-2xl text-ink-2">
              A subscrição e os pagamentos ainda não estão disponíveis. Não existem planos pagos activos neste momento.
            </p>
            <Button href="/registo" size="lg" className="mt-6">Criar conta</Button>
          </Reveal>
        </div>
      </section>

      {/* ——— FAQ ——— */}
      <section className="mx-auto max-w-3xl px-5 py-16 md:py-24">
        <Reveal>
          <h2 className="display text-3xl md:text-[2.6rem] font-extrabold">
            Perguntas frequentes
          </h2>
        </Reveal>
        <div className="mt-8 card overflow-hidden">
          {FAQ.map((f) => (
            <details key={f.q} className="group border-b border-border last:border-b-0">
              <summary className="flex items-center justify-between gap-4 px-6 py-4 cursor-pointer font-bold text-[15px] list-none [&::-webkit-details-marker]:hidden">
                {f.q}
                <span className="text-ink-2 transition-transform group-open:rotate-45">
                  <IconArrowRight width={16} height={16} className="rotate-90" />
                </span>
              </summary>
              <p className="px-6 pb-5 text-sm text-ink-2 leading-relaxed">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ——— CTA final ——— */}
      <section className="mx-auto max-w-6xl px-5 pb-16 md:pb-24">
        <Reveal>
          <div className="rounded-[18px] bg-[#172033] text-white shadow-[var(--shadow-card)] ring-1 ring-white/10 overflow-hidden">
            <div className="ruled px-7 md:px-14 py-14 md:py-20 text-center" style={{ ["--rule" as string]: "rgba(255,255,255,0.07)" }}>
              <span className="stamp text-accent border-accent inline-block mb-6">
                Pronto a publicar
              </span>
              <h2 className="display text-3xl md:text-[3rem] font-extrabold max-w-2xl mx-auto leading-[1.06]">
                A próxima publicação da tua marca pode estar pronta em minutos.
              </h2>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Button href="/registo" size="lg" variant="accent">
                  Começar gratuitamente
                </Button>
                <Button
                  href="/templates"
                  size="lg"
                  className="bg-white/10 text-white hover:bg-white/20 border border-white/20"
                >
                  Explorar templates
                </Button>
              </div>
              <p className="mt-5 text-xs text-white/70">Sem cartão · Pagamentos ainda não estão activos · Editar exige conta gratuita (~1 minuto)</p>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ——— footer ——— */}
      <footer className="border-t border-border bg-surface">
        <div aria-hidden className="h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
        <div className="mx-auto max-w-6xl px-5 py-12 grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-2.5 font-extrabold">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.svg" alt="" className="w-7 h-7" />
              AngoSocial
            </div>
            <p className="mt-3 text-sm text-ink-2 max-w-xs">
              Criação e gestão de publicações para Instagram, Facebook e além —
              feito para o dia a dia dos negócios lusófonos.
            </p>
          </div>
          {[
            {
              t: "Produto",
              links: [
                ["Templates", "/templates"],
                ["Criar publicação", "/criar"],
                ["Calendário", "/calendario"],
                ["Planos", "/planos"],
              ],
            },
            {
              t: "Recursos",
              links: [
                ["Ajuda", "/ajuda"],
                ["Marca", "/marcas"],
                ["Projetos", "/projetos"],
                ["Equipa", "/equipa"],
              ],
            },
            {
              t: "Conta",
              links: [
                ["Entrar", "/login"],
                ["Criar conta", "/registo"],
                ["Definições", "/definicoes"],
              ],
            },
          ].map((col) => (
            <div key={col.t}>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-ink-2">
                {col.t}
              </p>
              <ul className="mt-3.5 space-y-2.5 text-sm">
                {col.links.map(([label, href]) => (
                  <li key={label}>
                    <Link href={href} className="text-ink-2 hover:text-ink transition-colors font-medium">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-5 flex flex-wrap items-center justify-between gap-3 text-xs text-ink-2">
            <p>© 2026 AngoSocial</p>
            <p className="flex items-center gap-4">
              <Link href="/ajuda" className="hover:text-ink">Ajuda</Link>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
