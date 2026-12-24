import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui";
import { formatDate, formatDateTime, STATUS_META } from "@/lib/utils";
import type { PostStatus } from "@/lib/types";

export const instant = false;

type Row = Record<string, number>;
const val = (obj: Row | null | undefined, key: string) => Object.entries(obj ?? {}).find(([k]) => k === key)?.[1] ?? 0;

export default async function AnalyticsPage() {
  const supabase = await createClient();
  // Queries enxutas para a página abrir rápido: sem width/height
  // (não são usados nos agregados) e a contagem de ficheiros em
  // `head` em vez de descarregar todos os ids. A coluna `pages` tem
  // mesmo de vir inteira — é dela que se contam páginas/carrosséis
  // (o PostgREST não expõe jsonb_array_length sem RPC).
  const [{ data: posts }, { data: brands }, { data: projects }, { count: filesCount }] =
    await Promise.all([
      supabase
        .from("posts")
        .select("id, title, status, format, pages, hashtags, scheduled_at, created_at, updated_at, brand_id")
        .order("updated_at", { ascending: false }),
      supabase.from("brands").select("id, name, primary_color"),
      supabase.from("projects").select("id, name"),
      supabase.from("files").select("id", { count: "exact", head: true }),
    ]);

  const rows = posts ?? [];
  const byStatus = rows.reduce<Row>((acc, p) => {
    acc[p.status] = (acc[p.status] ?? 0) + 1;
    return acc;
  }, {});
  const byFormat = rows.reduce<Row>((acc, p) => {
    acc[p.format] = (acc[p.format] ?? 0) + 1;
    return acc;
  }, {});
  const byBrand = rows.reduce<Row>((acc, p) => {
    const key = (brands ?? []).find((b) => b.id === p.brand_id)?.name ?? "Sem marca";
    acc[key] = (acc[key] ?? 0) + 1;
    return acc;
  }, {});

  const now = new Date();
  const in7 = new Date(now.getTime() + 7 * 86400000);
  const agendados = rows.filter((p) => p.scheduled_at && new Date(p.scheduled_at) >= now && new Date(p.scheduled_at) <= in7);
  const publicadosMes = rows.filter(
    (p) => p.status === "publicada" && new Date(p.updated_at) >= new Date(now.getFullYear(), now.getMonth(), 1)
  );

  const pagesOf = (pages: unknown) => (Array.isArray(pages) ? pages.length : 1);
  const carrosséis = rows.filter((p) => pagesOf(p.pages) > 1);
  const mediaPaginas = carrosséis.length
    ? (carrosséis.reduce((s, p) => s + pagesOf(p.pages), 0) / carrosséis.length).toFixed(1)
    : "—";

  // actividade dos últimos 14 dias
  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - (13 - i));
    d.setHours(0, 0, 0, 0);
    const next = new Date(d.getTime() + 86400000);
    const n = rows.filter((p) => {
      const t = new Date(p.updated_at).getTime();
      return t >= d.getTime() && t < next.getTime();
    }).length;
    return { label: `${d.getDate()}`, iso: d.toISOString(), n };
  });
  const maxDay = Math.max(1, ...days.map((d) => d.n));

  const tags = rows
    .flatMap((p) => (p.hashtags ?? "").split(/[\s,]+/))
    .map((t) => t.trim())
    .filter((t) => t.startsWith("#"))
    .reduce<Row>((acc, t) => {
      const key = t.toLowerCase();
      acc[key] = (acc[key] ?? 0) + 1;
      return acc;
    }, {});
  const topTags = Object.entries(tags)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);

  const kpis = [
    { label: "Publicações", value: rows.length, hint: `${byStatus["publicada"] ?? 0} publicadas` },
    { label: "Rascunhos", value: byStatus["rascunho"] ?? 0, hint: "a precisar de atenção" },
    { label: "Agendadas (7 dias)", value: agendados.length, hint: agendados[0]?.scheduled_at ? `próxima ${formatDate(agendados[0].scheduled_at)}` : "sem agenda" },
    { label: "Publicadas este mês", value: publicadosMes.length, hint: "por data de actualização" },
    { label: "Carrosséis", value: carrosséis.length, hint: `média ${mediaPaginas} páginas` },
    { label: "Marcas", value: (brands ?? []).length, hint: `${(projects ?? []).length} projetos` },
    { label: "Ficheiros", value: filesCount ?? 0, hint: "na biblioteca" },
    { label: "Em aprovação", value: byStatus["em_revisao"] ?? 0, hint: "fila da equipa" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Analytics</h1>
        <p className="mt-1 text-sm text-ink-2">
          O que existe na tua conta, como está distribuído e o que se mexeu nos últimos 14 dias. Números vindos dos teus
          posts — sem estimativas nem dados inventados.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {kpis.map((k) => (
          <Card key={k.label} className="px-4 py-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wide text-ink-2">{k.label}</p>
            <p className="tnum mt-1 text-2xl font-extrabold">{k.value}</p>
            <p className="text-[11px] text-ink-2">{k.hint}</p>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card className="p-5">
          <h2 className="mb-3 text-[15px] font-extrabold">Actividade (14 dias)</h2>
          <div className="flex h-40 items-end gap-1.5">
            {days.map((d) => (
              <div key={d.iso} className="flex flex-1 flex-col items-center gap-1">
                <div
                  className="w-full rounded-t bg-primary/80"
                  style={{ height: `${Math.max(3, (d.n / maxDay) * 120)}px` }}
                  title={`${d.n} publicações`}
                />
                <span className="tnum text-[10px] text-ink-2">{d.label}</span>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-ink-2">Altura = publicações actualizadas nesse dia.</p>
        </Card>

        <Card className="p-5">
          <h2 className="mb-3 text-[15px] font-extrabold">Por estado</h2>
          <ul className="space-y-1.5">
            {(Object.keys(byStatus) as PostStatus[]).map((s) => (
              <li key={s} className="flex items-center justify-between gap-2 text-[13px]">
                <span className="font-semibold">{STATUS_META[s]?.label ?? s}</span>
                <span className="tnum font-bold">{byStatus[s]}</span>
              </li>
            ))}
            {(Object.keys(byStatus) as PostStatus[]).length === 0 && (
              <li className="text-[13px] text-ink-2">Sem publicações ainda.</li>
            )}
          </ul>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5">
          <h2 className="mb-3 text-[15px] font-extrabold">Formatos</h2>
          <ul className="space-y-1.5">
            {Object.entries(byFormat)
              .sort((a, b) => b[1] - a[1])
              .slice(0, 6)
              .map(([f, n]) => (
                <li key={f} className="flex items-center justify-between gap-2 text-[13px]">
                  <span className="tnum text-ink-2">{f}</span>
                  <span className="font-bold">{n}</span>
                </li>
              ))}
            {Object.keys(byFormat).length === 0 && <li className="text-[13px] text-ink-2">—</li>}
          </ul>
        </Card>

        <Card className="p-5">
          <h2 className="mb-3 text-[15px] font-extrabold">Por marca</h2>
          <ul className="space-y-1.5">
            {Object.entries(byBrand)
              .sort((a, b) => b[1] - a[1])
              .map(([name, n]) => (
                <li key={name} className="flex items-center justify-between gap-2 text-[13px]">
                  <span className="font-semibold">{name}</span>
                  <span className="tnum font-bold">{n}</span>
                </li>
              ))}
            {Object.keys(byBrand).length === 0 && <li className="text-[13px] text-ink-2">—</li>}
          </ul>
        </Card>

        <Card className="p-5">
          <h2 className="mb-3 text-[15px] font-extrabold">Hashtags mais usadas</h2>
          <div className="flex flex-wrap gap-1.5">
            {topTags.map(([tag, n]) => (
              <span key={tag} className="rounded-full bg-surface-2 px-2.5 py-1 text-[11px] font-bold">
                {tag} <span className="tnum text-ink-2">{n}</span>
              </span>
            ))}
            {topTags.length === 0 && <span className="text-[13px] text-ink-2">Sem hashtags registadas.</span>}
          </div>
        </Card>
      </div>

      <Card className="p-5">
        <h2 className="mb-2 text-[15px] font-extrabold">Últimas actualizações</h2>
        <ul className="divide-y divide-border">
          {rows.slice(0, 8).map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-2 py-2 text-[13px]">
              <span className="min-w-0 flex-1 truncate font-semibold">{p.title}</span>
              <span className="text-[11px] text-ink-2">{STATUS_META[p.status as PostStatus]?.label ?? p.status}</span>
              <span className="tnum text-[11px] text-ink-2">{formatDateTime(p.updated_at)}</span>
            </li>
          ))}
          {rows.length === 0 && <li className="py-3 text-[13px] text-ink-2">Ainda não há publicações.</li>}
        </ul>
      </Card>

      <Card className="p-5">
        <h2 className="text-[15px] font-extrabold">O que este ecrã não faz</h2>
        <p className="mt-1.5 text-[13px] leading-relaxed text-ink-2">
          Aqui só entram números do teu conteúdo no AngoSocial. As métricas reais das redes (seguidores, gostos, comentários)
          vivem em «Ligações», lidas pela Graph API da Meta quando ligas uma conta — sem ligação, não há impressões, alcance
          nem cliques para mostrar, e preferimos não inventar.
        </p>
      </Card>
    </div>
  );
}
