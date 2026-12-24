"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CanvasRenderer } from "@/components/CanvasRenderer";
import { Stamp } from "@/components/ui";
import { cn } from "@/lib/utils";
import type { CanvasDoc } from "@/lib/types";
import { IconChevronLeft, IconChevronRight, IconClock } from "@/components/icons";

type CalItem = {
  id: string;
  title: string | null;
  format: string;
  status: string;
  canvas: CanvasDoc;
  scheduled_at: string;
  brand_name: string | null;
  brand_color: string;
};

const WEEKDAYS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
const MONTHS = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

function monthGrid(year: number, month: number): (Date | null)[][] {
  const first = new Date(year, month, 1);
  const startPad = (first.getDay() + 6) % 7; // Monday-first
  const days = new Date(year, month + 1, 0).getDate();
  const cells: (Date | null)[] = Array(startPad).fill(null);
  for (let d = 1; d <= days; d++) cells.push(new Date(year, month, d));
  while (cells.length % 7 !== 0) cells.push(null);
  const rows: (Date | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
  return rows;
}

const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

export function CalendarClient({ items }: { items: CalItem[] }) {
  const now = new Date();
  const [cursor, setCursor] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [view, setView] = useState<"mes" | "agenda">("mes");
  const [selected, setSelected] = useState<string | null>(null);

  const byDay = useMemo(() => {
    const map = new Map<string, CalItem[]>();
    for (const it of items) {
      const d = new Date(it.scheduled_at);
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(it);
    }
    return map;
  }, [items]);

  const rows = useMemo(() => monthGrid(cursor.y, cursor.m), [cursor]);
  const selectedItems = selected ? byDay.get(selected) ?? [] : [];

  const shift = (delta: number) => {
    const d = new Date(cursor.y, cursor.m + delta, 1);
    setCursor({ y: d.getFullYear(), m: d.getMonth() });
  };

  const today = new Date();

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1">
          <button onClick={() => shift(-1)} aria-label="Mês anterior" className="grid h-9 w-9 place-items-center rounded-xl border border-border bg-card text-muted-foreground transition hover:text-foreground">
            <IconChevronLeft size={18} />
          </button>
          <button onClick={() => shift(1)} aria-label="Mês seguinte" className="grid h-9 w-9 place-items-center rounded-xl border border-border bg-card text-muted-foreground transition hover:text-foreground">
            <IconChevronRight size={18} />
          </button>
          <h2 className="ml-2 text-lg font-extrabold">
            {MONTHS[cursor.m]} <span className="tnum text-muted-foreground">{cursor.y}</span>
          </h2>
        </div>
        <button
          onClick={() => { setCursor({ y: today.getFullYear(), m: today.getMonth() }); setSelected(null); }}
          className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-bold text-muted-foreground transition hover:text-foreground"
        >
          Hoje
        </button>

        <div className="ml-auto flex items-center gap-1 rounded-xl border border-border bg-card p-1">
          {(["mes", "agenda"] as const).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-bold transition",
                view === v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {v === "mes" ? "Mês" : "Agenda"}
            </button>
          ))}
        </div>
      </div>

      {view === "mes" ? (
        <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
          {/* ledger column rhythm: 7 columns of ruled paper */}
          <div className="overflow-hidden rounded-[var(--radius-card)] border border-border bg-card shadow-[var(--shadow-card)]">
            <div className="grid grid-cols-7 border-b border-border bg-[var(--surface-2)]">
              {WEEKDAYS.map((w) => (
                <div key={w} className="px-2 py-2.5 text-center text-xs font-extrabold uppercase tracking-widest text-muted-foreground">
                  {w}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7">
              {rows.flat().map((d, i) => {
                const key = d ? `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}` : `x${i}`;
                const dayItems = d ? byDay.get(key) ?? [] : [];
                const isToday = d && sameDay(d, today);
                const isSelected = selected === key;
                return (
                  <button
                    key={key}
                    disabled={!d}
                    onClick={() => setSelected(isSelected ? null : key)}
                    className={cn(
                      "ruled min-h-28 border-b border-r border-border/60 p-1.5 text-left transition last:border-r-0",
                      !d && "cursor-default bg-[var(--surface-2)]/40",
                      isSelected && "bg-primary/10 ring-1 ring-inset ring-primary",
                      d && !isSelected && "hover:bg-[var(--surface-2)]",
                    )}
                  >
                    {d && (
                      <>
                        <span
                          className={cn(
                            "tnum inline-grid h-6 w-6 place-items-center rounded-full text-xs font-bold",
                            isToday ? "bg-primary text-primary-foreground" : "text-muted-foreground",
                          )}
                        >
                          {d.getDate()}
                        </span>
                        <div className="mt-1 space-y-1">
                          {dayItems.slice(0, 3).map((it) => (
                            <div
                              key={it.id}
                              className="flex items-center gap-1 truncate rounded-md px-1 py-0.5 text-[11px] font-bold text-white"
                              style={{ backgroundColor: it.status === "agendada" ? it.brand_color : "#9CA3AF" }}
                            >
                              <IconClock size={10} className="shrink-0" />
                              <span className="tnum shrink-0">{new Date(it.scheduled_at).toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" })}</span>
                              <span className="truncate">{it.title ?? "Sem título"}</span>
                            </div>
                          ))}
                          {dayItems.length > 3 && (
                            <div className="px-1 text-[11px] font-bold text-muted-foreground">+{dayItems.length - 3} mais</div>
                          )}
                        </div>
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* day detail ledger card */}
          <div className="card h-fit space-y-3">
            <h3 className="flex items-center gap-2 text-[13px] font-extrabold uppercase tracking-widest text-ink">
              <span className="h-4 w-1 shrink-0 rounded-full bg-primary" aria-hidden />
              {selected
                ? new Date(Number(selected.split("-")[0]), Number(selected.split("-")[1]), Number(selected.split("-")[2]))
                    .toLocaleDateString("pt-PT", { weekday: "long", day: "numeric", month: "long" })
                : "Escolhe um dia"}
            </h3>
            {!selected && (
              <p className="text-sm text-muted-foreground">
                Toca num dia com publicações para ver o detalhe. Os dias com agendamentos ficam marcados com a cor da marca.
              </p>
            )}
            {selectedItems.map((it) => (
              <Link key={it.id} href={`/editor/${it.id}`} className="block space-y-2 rounded-xl border border-border p-2 transition hover:border-primary">
                <div className="flex items-center justify-between gap-2">
                  <span className="tnum text-sm font-extrabold">
                    {new Date(it.scheduled_at).toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" })}
                  </span>
                  <Stamp kind={it.status} small />
                </div>
                <div className="canvas-cq aspect-square overflow-hidden rounded-lg border border-border">
                  <CanvasRenderer doc={it.canvas} className="h-full w-full" />
                </div>
                <p className="text-sm font-bold">{it.title ?? "Sem título"}</p>
                <p className="text-xs text-muted-foreground">{it.brand_name ?? "—"}</p>
              </Link>
            ))}
            {selected && selectedItems.length === 0 && (
              <p className="text-sm text-muted-foreground">Sem publicações neste dia.</p>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          {items.length === 0 && (
            <div className="card text-sm text-muted-foreground">
              Ainda não há nada agendado — <Link href="/criar" className="font-bold text-primary underline-offset-2 hover:underline">cria uma publicação</Link> e escolhe data.
            </div>
          )}
          {items.map((it) => {
            const d = new Date(it.scheduled_at);
            return (
              <Link
                key={it.id}
                href={`/editor/${it.id}`}
                className="card flex items-center gap-4 p-3 transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]"
              >
                <div className="ruled hidden h-14 w-16 shrink-0 place-items-center rounded-lg border border-border bg-[var(--surface-2)] text-center sm:grid">
                  <div>
                    <div className="tnum text-lg font-extrabold leading-none">{String(d.getDate()).padStart(2, "0")}</div>
                    <div className="text-[10px] font-bold uppercase text-muted-foreground">
                      {MONTHS[d.getMonth()].slice(0, 3)}
                    </div>
                  </div>
                </div>
                <div className="canvas-cq h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-border">
                  <CanvasRenderer doc={it.canvas} className="h-full w-full" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">{it.title ?? "Sem título"}</p>
                  <p className="tnum flex items-center gap-2 text-xs text-muted-foreground">
                    <IconClock size={12} />
                    {fmtAgenda(it.scheduled_at)} · {it.brand_name ?? "—"}
                  </p>
                </div>
                <Stamp kind={it.status} small />
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}

function fmtAgenda(iso: string) {
  return new Date(iso).toLocaleString("pt-PT", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}
