import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Button, Card, Stamp, SectionTitle } from "@/components/ui";
import { CanvasRenderer } from "@/components/CanvasRenderer";
import { IconArrowRight, IconCalendar, IconClock, IconPlus, IconSparkle, IconType } from "@/components/icons";
import {
  cn,
  formatDateTime,
  greeting,
  relativeTime,
} from "@/lib/utils";
import type { Post, PostStatus, Project } from "@/lib/types";

const SHORTCUTS: { label: string; format: string; hint: string }[] = [
  { label: "Publicação quadrada", format: "ig-square", hint: "1080 × 1080" },
  { label: "Story", format: "ig-story", hint: "1080 × 1920" },
  { label: "Capa de Reel", format: "ig-reel", hint: "1080 × 1920" },
  { label: "Carrossel", format: "ig-carousel", hint: "múltiplas páginas" },
  { label: "Banner de Facebook", format: "fb-banner", hint: "1640 × 624" },
  { label: "Anúncio", format: "ig-ad", hint: "formato pago" },
  { label: "Flyer", format: "ig-portrait", hint: "1080 × 1350" },
  { label: "Capa de destaque", format: "fb-cover", hint: "820 × 312" },
  { label: "Frase", format: "ig-square", hint: "destaque tipográfico" },
  { label: "Promoção de produto", format: "ig-square", hint: "preço + CTA" },
];

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [postsRes, projectsRes, favRes, templatesRes] = await Promise.all([
    supabase
      .from("posts")
      .select("*")
      .order("updated_at", { ascending: false })
      .limit(50),
    supabase.from("projects").select("*").eq("status", "ativo"),
    supabase.from("favorites").select("template_id", { count: "exact", head: true }),
    supabase.from("templates").select("id", { count: "exact", head: true }).eq("active", true),
  ]);

  const posts = (postsRes.data ?? []) as Post[];
  const projects = (projectsRes.data ?? []) as Project[];

  const now = new Date();
  const thisMonth = posts.filter((p) => {
    const d = new Date(p.created_at);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });
  const byStatus = (s: PostStatus) => posts.filter((p) => p.status === s);
  const scheduled = posts
    .filter((p) => p.status === "agendada" && p.scheduled_at)
    .sort((a, b) => a.scheduled_at!.localeCompare(b.scheduled_at!));
  const recent = posts.slice(0, 4);

  const stats = [
    { label: "Publicações este mês", value: thisMonth.length },
    { label: "Rascunhos", value: byStatus("rascunho").length },
    { label: "Agendadas", value: scheduled.length },
    { label: "Templates guardados", value: favRes.count ?? 0 },
    { label: "Publicadas", value: byStatus("publicada").length },
    { label: "Projetos ativos", value: projects.length },
  ];

  const name =
    (user?.user_metadata?.full_name as string | undefined)?.split(" ")[0] ??
    "criador";

  return (
    <div className="space-y-10">
      {/* cabeçalho */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display text-2xl md:text-[2rem] font-extrabold">
            {greeting()}, {name}.
          </h1>
          <p className="text-sm text-ink-2 mt-1 tnum">
            {thisMonth.length} publicações criadas este mês · {scheduled.length}{" "}
            agendadas · {byStatus("em_revisao").length} em revisão
          </p>
        </div>
        <Button href="/criar" size="lg">
          <IconPlus width={17} height={17} /> Criar publicação
        </Button>
      </div>

      {/* cartões de resumo */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        {stats.map((s) => (
          <Card key={s.label} className="px-4 py-3.5">
            <p className="tnum text-2xl font-extrabold leading-none">{s.value}</p>
            <p className="text-xs text-ink-2 mt-1.5 leading-snug">{s.label}</p>
          </Card>
        ))}
      </div>

      {/* continuar a trabalhar */}
      <section>
        <SectionTitle
          title="Continuar a trabalhar"
          action={
            <Link href="/conteudos" className="text-xs font-bold text-primary hover:underline">
              Ver todos →
            </Link>
          }
        />
        <Card className="overflow-hidden">
          {recent.length === 0 && (
            <p className="p-6 text-sm text-ink-2">
              Ainda não tens publicações. Cria a primeira em minutos.
            </p>
          )}
          {recent.map((p) => (
            <div
              key={p.id}
              className="flex items-center gap-4 px-4 sm:px-5 py-3.5 border-b border-border last:border-b-0"
            >
              <div className="w-12 h-12 rounded-lg overflow-hidden border border-border shrink-0 bg-surface-2">
                <CanvasRenderer doc={p.canvas} width={p.width} height={p.height} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold truncate">{p.title}</p>
                <p className="text-xs text-ink-2 truncate tnum">
                  {p.format.replace("ig-", "").replace("fb-", "")} · editado{" "}
                  {relativeTime(p.updated_at)}
                </p>
              </div>
              <Stamp status={p.status} className="hidden sm:inline-flex" />
              <Button href={`/editor/${p.id}`} size="sm" variant="secondary">
                Continuar
              </Button>
            </div>
          ))}
        </Card>
      </section>

      <div className="grid lg:grid-cols-[1.2fr_1fr] gap-8">
        {/* criar rapidamente */}
        <section>
          <SectionTitle title="Criar rapidamente" />
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {SHORTCUTS.map((s) => (
              <Link
                key={s.label}
                href={`/criar?format=${s.format}`}
                className="card px-3.5 py-3 hover:border-primary/50 hover:shadow-[0_0_0_1px_var(--primary)] transition-all group"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-bold leading-snug">{s.label}</span>
                  <IconPlus
                    width={14}
                    height={14}
                    className="text-ink-2 group-hover:text-primary shrink-0 mt-0.5"
                  />
                </div>
                <p className="text-[11px] text-ink-2 mt-1 tnum">{s.hint}</p>
              </Link>
            ))}
            <Link
              href="/criar-qualquer-coisa"
              className="card px-3.5 py-3 hover:border-primary/50 hover:shadow-[0_0_0_1px_var(--primary)] transition-all group col-span-2 sm:col-span-1 bg-primary-soft/40"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-bold leading-snug">Criar qualquer coisa</span>
                <IconSparkle width={14} height={14} className="text-primary shrink-0 mt-0.5" />
              </div>
              <p className="text-[11px] text-ink-2 mt-1">Flyer, currículo, convite, catálogo…</p>
            </Link>
            <Link
              href="/ferramentas"
              className="card px-3.5 py-3 hover:border-primary/50 hover:shadow-[0_0_0_1px_var(--primary)] transition-all group"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-bold leading-snug">Ferramentas</span>
                <IconArrowRight width={14} height={14} className="text-ink-2 group-hover:text-primary shrink-0 mt-0.5" />
              </div>
              <p className="text-[11px] text-ink-2 mt-1">Analisar · legendas · infográficos</p>
            </Link>
            <Link
              href="/ai"
              className="card px-3.5 py-3 hover:border-primary/50 hover:shadow-[0_0_0_1px_var(--primary)] transition-all group"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-bold leading-snug">AngoSocial AI</span>
                <IconSparkle width={14} height={14} className="text-primary shrink-0 mt-0.5" />
              </div>
              <p className="text-[11px] text-ink-2 mt-1">Legendas · campanhas · calendário</p>
            </Link>
            <Link
              href="/analytics"
              className="card px-3.5 py-3 hover:border-primary/50 hover:shadow-[0_0_0_1px_var(--primary)] transition-all group"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-bold leading-snug">Analytics</span>
                <IconArrowRight width={14} height={14} className="text-ink-2 group-hover:text-primary shrink-0 mt-0.5" />
              </div>
              <p className="text-[11px] text-ink-2 mt-1">Actividade, formatos e marcas</p>
            </Link>
          </div>
        </section>

        {/* próximas publicações */}
        <section>
          <SectionTitle
            title="Próximas publicações"
            action={
              <Link href="/calendario" className="text-xs font-bold text-primary hover:underline">
                Calendário →
              </Link>
            }
          />
          <Card className="overflow-hidden">
            {scheduled.length === 0 && (
              <div className="p-6 text-sm text-ink-2">
                Nada agendado. Planeia a próxima publicação no calendário.
              </div>
            )}
            {scheduled.slice(0, 5).map((p) => (
              <div
                key={p.id}
                className="flex items-center gap-3.5 px-4 sm:px-5 py-3.5 border-b border-border last:border-b-0"
              >
                <div className="text-center shrink-0 w-14">
                  <p className="tnum text-lg font-extrabold leading-none">
                    {p.scheduled_at ? new Date(p.scheduled_at).getDate() : "—"}
                  </p>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-ink-2 mt-1">
                    {p.scheduled_at
                      ? new Date(p.scheduled_at).toLocaleDateString("pt-PT", { month: "short" })
                      : ""}
                  </p>
                </div>
                <div className="w-px h-9 bg-border shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold truncate">{p.title}</p>
                  <p className="text-xs text-ink-2 flex items-center gap-1.5 tnum">
                    <IconClock width={12} height={12} />
                    {formatDateTime(p.scheduled_at)} · {p.format.startsWith("fb") ? "Facebook" : "Instagram"}
                  </p>
                </div>
                <Stamp status={p.status} />
              </div>
            ))}
            <div className="px-5 py-3 bg-surface-2/60 flex items-center gap-2 text-xs text-ink-2">
              <IconCalendar width={14} height={14} />
              Arrasta publicações no calendário para mudar a data.
            </div>
          </Card>
        </section>
      </div>

      {/* atalho de template */}
      <section>
        <SectionTitle
          title="Começar de um template"
          action={
            <Link href="/templates" className="text-xs font-bold text-primary hover:underline">
              Biblioteca completa →
            </Link>
          }
        />
        <div className="flex flex-wrap gap-2.5">
          {["Promoções", "Menus", "Eventos", "Frases", "Novidades", "Fitness", "Imobiliário"].map(
            (c) => (
              <Link
                key={c}
                href={`/templates?categoria=${encodeURIComponent(c)}`}
                className={cn(
                  "px-4 py-2 rounded-full border border-border bg-surface text-sm font-semibold",
                  "hover:border-primary hover:text-primary transition-colors"
                )}
              >
                {c}
              </Link>
            )
          )}
          <Link
            href="/criar"
            className="px-4 py-2 rounded-full bg-primary text-white text-sm font-semibold hover:bg-primary-strong transition-colors inline-flex items-center gap-1.5"
          >
            <IconType width={14} height={14} /> Em branco
          </Link>
        </div>
      </section>

      <p className="text-xs text-ink-2 flex items-center gap-1.5 pt-2">
        <IconArrowRight width={13} height={13} />
        Resumo dos dados guardados na tua conta.
      </p>
    </div>
  );
}

// rota dinâmica (cookies/sessão) — bloqueia o prerender de propósito
export const instant = false;
