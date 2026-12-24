// social-import — leitura pública de perfis e métricas de contas autorizadas por OAuth.
// Os tokens são consultados no servidor, filtrados por owner_id e nunca devolvidos ao browser.
// Host Graph por conta: scope='instagram_login' → graph.instagram.com;
// restantes (unified_login) → graph.facebook.com/v27.0.
import { createClient } from "npm:@supabase/supabase-js@2";

const GRAPH = "https://graph.facebook.com/v27.0";
const IG_GRAPH = "https://graph.instagram.com";
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
type Platform = "instagram" | "facebook" | "outro";
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store" },
});
function platformOf(raw: string): Platform {
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:" || u.username || u.password) return "outro";
    const h = u.hostname.toLowerCase();
    if (h === "instagram.com" || h.endsWith(".instagram.com")) return "instagram";
    if (h === "facebook.com" || h.endsWith(".facebook.com") || h === "fb.com" || h.endsWith(".fb.com")) return "facebook";
  } catch { /* URL inválido */ }
  return "outro";
}
function meta(html: string, property: string): string | null {
  const tags = html.match(/<meta\b[^>]*>/gi) ?? [];
  for (const tag of tags) {
    const p = tag.match(/\b(?:property|name)\s*=\s*["']([^"']+)["']/i)?.[1];
    if (p?.toLowerCase() !== property.toLowerCase()) continue;
    return tag.match(/\bcontent\s*=\s*["']([^"']*)["']/i)?.[1] ?? null;
  }
  return null;
}
function count(text: string | null) {
  if (!text) return null;
  const m = text.match(/([\d.,]+)\s*([kKmM]|mil|milhões?|thousand|million)?\s*(?:seguidores|followers|likes|gostos)/i);
  if (!m) return null;
  const n = Number(m[1].replace(/\./g, "").replace(",", "."));
  if (!Number.isFinite(n)) return null;
  const unit = (m[2] ?? "").toLowerCase();
  return Math.round(n * (["k", "mil", "thousand"].includes(unit) ? 1000 : ["m", "milhão", "milhões", "million"].includes(unit) ? 1000000 : 1));
}
async function publicRead(raw: string) {
  const platform = platformOf(raw);
  if (platform === "outro") return { ok: false, metodo: "meta-tags", bloqueado: true, campos: null, posts: [], avisos: ["Usa um link HTTPS válido de instagram.com ou facebook.com."] };
  try {
    const response = await fetch(raw, { redirect: "error", headers: { "User-Agent": "Mozilla/5.0 (compatible; AngoSocial/1.0)", Accept: "text/html" }, signal: AbortSignal.timeout(12000) });
    const html = (await response.text()).slice(0, 500000);
    const title = meta(html, "og:title");
    const description = meta(html, "og:description") ?? meta(html, "description");
    const image = meta(html, "og:image");
    const handle = title?.match(/@([A-Za-z0-9._]+)/)?.[1] ?? new URL(raw).pathname.split("/").filter(Boolean)[0] ?? null;
    const followers = count(description) ?? count(title);
    const blocked = response.status >= 400 || !description && !title;
    const warnings: string[] = [];
    if (response.status === 429) warnings.push("A rede limitou os pedidos (429).");
    if (response.status === 400) warnings.push("A rede recusou a leitura automática (400).");
    if (!title && !description) warnings.push("A página não expôs meta tags de perfil.");
    if (platform === "instagram") warnings.push("A leitura pública do Instagram pode estar limitada; os dados não disponíveis não são estimados.");
    return { ok: !blocked, metodo: "meta-tags", bloqueado: blocked, http_status: response.status, campos: { platform, url: raw, handle, display_name: title, bio: description, followers, image_url: image }, posts: [], avisos: warnings };
  } catch {
    return { ok: false, metodo: "meta-tags", bloqueado: true, campos: null, posts: [], avisos: ["A rede bloqueou a leitura ou não permitiu o redireccionamento. Não foram inventados dados."] };
  }
}
async function graphRead(platform: Platform, accountId: string, token: string, scope?: string | null) {
  const igLogin = scope === "instagram_login";
  const fields = platform === "instagram"
    ? (igLogin
      ? "id,username,followers_count,media_count,profile_picture_url,biography,media.limit(12){id,caption,media_type,permalink,timestamp,like_count,comments_count}"
      : "id,username,name,followers_count,media_count,profile_picture_url,biography,media.limit(12){id,caption,media_type,permalink,timestamp,like_count,comments_count}")
    : "id,name,fan_count,followers_count,link,posts.limit(12){id,message,created_time,permalink_url,shares,reactions.summary(true),comments.summary(true)}";
  const base = igLogin ? IG_GRAPH : GRAPH;
  const u = new URL(`${base}/${encodeURIComponent(accountId)}`);
  u.searchParams.set("fields", fields);
  u.searchParams.set("access_token", token);
  const response = await fetch(u, { signal: AbortSignal.timeout(20000) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const e = data?.error;
    return { ok: false, metodo: "graph", code: e?.code === 190 ? "token_invalido" : `graph_${response.status}`, avisos: [e?.message ?? `Graph API respondeu ${response.status}`] };
  }
  const d = data as Record<string, unknown>;
  const source = platform === "instagram" ? (d.media as { data?: unknown[] } | undefined)?.data ?? [] : (d.posts as { data?: unknown[] } | undefined)?.data ?? [];
  const posts = (source as Record<string, unknown>[]).map((p) => ({ id: p.id, texto: String(p.caption ?? p.message ?? "").slice(0, 600), tipo: p.media_type ?? "publicação", link: p.permalink ?? p.permalink_url, data: p.timestamp ?? p.created_time, gostos: p.like_count ?? (p.reactions as { summary?: { total_count?: number } } | undefined)?.summary?.total_count ?? 0, comentarios: p.comments_count ?? (p.comments as { summary?: { total_count?: number } } | undefined)?.summary?.total_count ?? 0, partilhas: (p.shares as { count?: number } | undefined)?.count ?? 0 }));
  return { ok: true, metodo: "graph", campos: { platform, account_id: d.id, handle: platform === "instagram" ? d.username ?? null : d.name ?? null, display_name: d.name ?? d.username ?? null, bio: d.biography ?? null, followers: platform === "instagram" ? d.followers_count ?? null : d.fan_count ?? null, posts_count: d.media_count ?? null, image_url: d.profile_picture_url ?? null, link: d.link ?? null }, posts, avisos: [] };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "método não suportado" }, 405);
  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return json({ error: "serviço não configurado" }, 503);
  const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const admin = createClient(url, serviceKey, { auth: { persistSession: false } });
  const { data: auth, error: authError } = await admin.auth.getUser(jwt);
  if (authError || !auth.user) return json({ error: "sessão inválida" }, 401);
  const ownerId = auth.user.id;
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: "corpo inválido" }, 400); }
  const action = String(body.action ?? "status");
  if (action === "status") {
    const { data, error } = await admin.from("social_accounts").select("id, platform, account_id, username, page_name, scope, status, token_expires_at, last_sync_at, metrics").eq("owner_id", ownerId).order("created_at", { ascending: false });
    if (error) return json({ error: "Não foi possível carregar as contas ligadas." }, 500);
    return json({ oauth_configurado: Boolean(Deno.env.get("META_APP_ID") && Deno.env.get("META_APP_SECRET")), versao_graph: "v27.0", contas: data ?? [], nota: "Os tokens são privados e associados à conta autenticada." });
  }
  if (action === "publico") {
    const profileUrl = String(body.url ?? "");
    if (platformOf(profileUrl) === "outro") return json({ error: "Usa um URL HTTPS de instagram.com ou facebook.com." }, 400);
    return json(await publicRead(profileUrl));
  }
  if (action === "metricas") {
    const { data, error } = await admin.from("social_accounts").select("id, platform, account_id, access_token, scope").eq("owner_id", ownerId).neq("status", "desligado");
    if (error) return json({ error: "Não foi possível carregar as contas ligadas." }, 500);
    if (!data?.length) return json({ ok: false, code: "sem_contas", avisos: ["Ainda não ligaste nenhuma conta."] });
    const results = [];
    for (const account of data) {
      if (!account.access_token) { results.push({ account_id: account.account_id, ok: false, code: "token_em_falta" }); continue; }
      const result = await graphRead(account.platform as Platform, account.account_id, account.access_token, account.scope) as Record<string, unknown>;
      results.push({ account_id: account.account_id, platform: account.platform, ...result });
      await admin.from("social_accounts").update({ status: result.ok ? "ligado" : "erro", ...(result.ok ? { last_sync_at: new Date().toISOString(), username: (result.campos as { handle?: string | null } | undefined)?.handle ?? null, page_name: (result.campos as { display_name?: string | null } | undefined)?.display_name ?? null, metrics: { campos: result.campos, posts: result.posts, atualizado_em: new Date().toISOString() } } : {}) }).eq("id", account.id).eq("owner_id", ownerId);
    }
    return json({ ok: results.some((r) => r.ok), resultados: results });
  }
  if (action === "ligar" || action === "grafo") return json({ error: "A ligação manual foi removida. Usa a autorização oficial da Meta." }, 410);
  if (action === "desligar") {
    const id = String(body.id ?? "");
    if (!id) return json({ error: "falta o id" }, 400);
    const { error } = await admin.from("social_accounts").delete().eq("id", id).eq("owner_id", ownerId);
    if (error) return json({ error: "Não foi possível desligar esta conta." }, 500);
    return json({ ok: true });
  }
  if (action === "guardar") {
    const profileUrl = String(body.url ?? "").trim();
    if (!profileUrl) return json({ error: "falta o link" }, 400);
    const campos = (body.campos ?? {}) as Record<string, unknown>;
    const { data, error } = await admin.from("competitor_snapshots").insert({ owner_id: ownerId, competitor_id: body.competitorId ? String(body.competitorId) : null, platform: String(body.platform ?? platformOf(profileUrl)), url: profileUrl, handle: campos.handle ? String(campos.handle) : null, display_name: campos.display_name ? String(campos.display_name) : null, bio: campos.bio ? String(campos.bio) : null, followers: Number.isFinite(Number(campos.followers)) ? Number(campos.followers) : null, posts_count: Number.isFinite(Number(campos.posts_count)) ? Number(campos.posts_count) : null, image_url: campos.image_url ? String(campos.image_url) : null, metodo: String(body.metodo ?? "manual"), bloqueado: Boolean(body.bloqueado), posts: Array.isArray(body.posts) ? body.posts : [], raw: null }).select("id, fetched_at").single();
    if (error) return json({ error: "Não foi possível guardar esta referência." }, 500);
    return json({ ok: true, snapshot: data });
  }
  return json({ error: "acção desconhecida" }, 400);
});
