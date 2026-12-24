import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Pesquisa de fotografias gratuitas para o editor, com cadeia de fontes:
 *
 * 1. Pexels — melhor qualidade, mas exige chave (PEXELS_API_KEY, só no
 *    servidor) e a emissão de novas chaves está **pausada** (2026).
 * 2. Openverse — sem chave; licenças abertas (Flickr, Wikimedia…).
 *    Anónimo tem limite de pesquisa apertado → respostas em cache (1h).
 * 3. Wikimedia Commons — sem chave nem limite apertado; último recurso.
 *
 * A primeira fonte que responder (mesmo com zero resultados) vence;
 * só se falha a montante é que se tenta a seguinte. Nada é inventado:
 * se todas falharem, responde 502 e o editor mostra erro com retry.
 */

interface StockPhoto {
  id: string;
  thumb: string;
  full: string;
  photographer: string;
  alt: string;
}

type ProviderId = "pexels" | "openverse" | "wikimedia";

interface Outcome {
  photos: StockPhoto[];
  totalResults: number;
  hasMore: boolean;
}

const UA = "AngoSocial/1.0 (stock-photo-search)";

/* ————— Pexels (requer chave) ————— */
interface PexelsPhoto {
  id: number;
  photographer?: string;
  alt?: string;
  src?: { medium?: string; large?: string; original?: string };
}
interface PexelsResponse {
  total_results?: number;
  photos?: PexelsPhoto[];
}

async function fromPexels(key: string, q: string, page: number): Promise<Outcome | null> {
  try {
    const url = `https://api.pexels.com/v1/search?query=${encodeURIComponent(q)}&per_page=12&page=${page}`;
    const res = await fetch(url, { headers: { Authorization: key }, next: { revalidate: 300 } });
    if (!res.ok) return null;
    const data = (await res.json()) as PexelsResponse;
    const photos: StockPhoto[] = (data.photos ?? [])
      .filter((p) => p.src?.medium && (p.src?.large || p.src?.original))
      .map((p) => ({
        id: String(p.id),
        thumb: p.src!.medium!,
        full: p.src!.large ?? p.src!.original!,
        photographer: p.photographer ?? "",
        alt: p.alt ?? "",
      }));
    const total = data.total_results ?? photos.length;
    return { photos, totalResults: total, hasMore: page * 12 < total };
  } catch {
    return null;
  }
}

/* ————— Openverse (sem chave) ————— */
interface OpenverseResult {
  id: string;
  title?: string;
  url?: string;
  thumbnail?: string;
  creator?: string;
}
interface OpenverseResponse {
  result_count?: number;
  page_count?: number;
  results?: OpenverseResult[];
}

async function fromOpenverse(q: string, page: number): Promise<Outcome | null> {
  try {
    const url = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&page=${page}&page_size=12`;
    const res = await fetch(url, { headers: { "User-Agent": UA }, next: { revalidate: 3600 } });
    if (!res.ok) return null;
    const data = (await res.json()) as OpenverseResponse;
    const photos: StockPhoto[] = (data.results ?? [])
      .filter((r) => r.url && r.thumbnail)
      .map((r) => ({
        id: r.id,
        thumb: r.thumbnail!,
        full: r.url!,
        photographer: r.creator ?? "",
        alt: r.title ?? "",
      }));
    return {
      photos,
      totalResults: data.result_count ?? photos.length,
      hasMore: page < (data.page_count ?? 0),
    };
  } catch {
    return null;
  }
}

/* ————— Wikimedia Commons (sem chave) ————— */
interface WikiImageInfo {
  url?: string;
  thumburl?: string;
  extmetadata?: { Artist?: { value?: string } };
}
interface WikiPage {
  pageid?: number;
  title?: string;
  index?: number;
  imageinfo?: WikiImageInfo[];
}
interface WikiResponse {
  continue?: { gsroffset?: number };
  query?: { pages?: Record<string, WikiPage> };
}

function stripHtml(s: string): string {
  return s
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60);
}

function titleToText(title: string): string {
  return title
    .replace(/^File:/i, "")
    .replace(/\.[a-zA-Z0-9]+$/, "")
    .replace(/_/g, " ")
    .trim();
}

async function fromWikimedia(q: string, page: number): Promise<Outcome | null> {
  try {
    const offset = (page - 1) * 12;
    const url =
      `https://commons.wikimedia.org/w/api.php?action=query&format=json` +
      `&generator=search&gsrsearch=${encodeURIComponent(q)}&gsrnamespace=6` +
      `&gsrlimit=12&gsroffset=${offset}&prop=imageinfo&iiprop=url%7Csize%7Cextmetadata&iiurlwidth=600`;
    const res = await fetch(url, { headers: { "User-Agent": UA }, next: { revalidate: 3600 } });
    if (!res.ok) return null;
    const data = (await res.json()) as WikiResponse;
    const pages = Object.values(data.query?.pages ?? {}).sort(
      (a, b) => (a.index ?? 0) - (b.index ?? 0),
    );
    const photos: StockPhoto[] = [];
    for (const pg of pages) {
      const ii = pg.imageinfo?.[0];
      if (!ii?.url) continue;
      photos.push({
        id: String(pg.pageid ?? ii.url),
        thumb: ii.thumburl ?? ii.url,
        full: ii.url,
        photographer: stripHtml(ii.extmetadata?.Artist?.value ?? "") || "Wikimedia Commons",
        alt: pg.title ? titleToText(pg.title) : "",
      });
    }
    return { photos, totalResults: photos.length, hasMore: Boolean(data.continue) };
  } catch {
    return null;
  }
}

/* ————— Endpoint ————— */
export async function GET(req: Request) {
  // Só utilizadores com sessão (a pesquisa vive dentro do editor):
  // sem isto, qualquer pessoa podia usar esta rota para gastar as
  // quotas dos fornecedores a partir do nosso domínio.
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") ?? "").trim().slice(0, 120);
  const pageRaw = Number.parseInt(searchParams.get("page") ?? "1", 10);
  const page = Number.isFinite(pageRaw) ? Math.min(10, Math.max(1, pageRaw)) : 1;
  if (!q) {
    return NextResponse.json({ error: "missing-query" }, { status: 400 });
  }

  const attempts: { id: ProviderId; run: () => Promise<Outcome | null> }[] = [];
  const pexelsKey = process.env.PEXELS_API_KEY;
  if (pexelsKey) attempts.push({ id: "pexels", run: () => fromPexels(pexelsKey, q, page) });
  attempts.push({ id: "openverse", run: () => fromOpenverse(q, page) });
  attempts.push({ id: "wikimedia", run: () => fromWikimedia(q, page) });

  for (const attempt of attempts) {
    const outcome = await attempt.run();
    if (outcome) {
      return NextResponse.json({
        photos: outcome.photos,
        page,
        totalResults: outcome.totalResults,
        hasMore: outcome.hasMore,
        provider: attempt.id,
      });
    }
  }
  return NextResponse.json({ error: "upstream" }, { status: 502 });
}
