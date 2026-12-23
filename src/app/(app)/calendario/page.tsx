import { createClient } from "@/lib/supabase/server";
import type { CanvasDoc } from "@/lib/types";
import { CalendarClient } from "./CalendarClient";

export default async function CalendarioPage() {
  const supabase = await createClient();
  const [{ data: posts }] = await Promise.all([
    supabase
      .from("posts")
      .select("id, title, format, status, canvas, scheduled_at, brands(name, primary_color)")
      .not("scheduled_at", "is", null)
      .order("scheduled_at", { ascending: true }),
  ]);

  const items = (posts ?? []).map((p) => {
    const br = Array.isArray(p.brands) ? (p.brands[0] ?? null) : p.brands;
    return {
      id: p.id,
      title: p.title,
      format: p.format,
      status: p.status,
      canvas: p.canvas as CanvasDoc,
      scheduled_at: p.scheduled_at as string,
      brand_name: br?.name ?? null,
      brand_color: br?.primary_color ?? "#4F46E5",
    };
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Calendário</h1>
          <p className="text-sm text-muted-foreground">{items.length} publicações agendadas — arrasta o ritmo da semana.</p>
        </div>
      </div>

      <CalendarClient items={items} />
    </div>
  );
}

// rota dinâmica (cookies/sessão) — bloqueia o prerender de propósito
export const instant = false;
