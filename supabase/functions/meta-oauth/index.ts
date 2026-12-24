// meta-oauth — ligação de contas Instagram/Facebook (dois fluxos):
//
//  'instagram' (recomendado): Instagram Login API clássica — o utilizador
//    autoriza em instagram.com/oauth/authorize com as credenciais do
//    Instagram; NÃO passa pelo Facebook Login nem por nenhuma
//    configuração (config_id), o que contorna o erro "Facebook Login is
//    currently unavailable for this app". O token (long-lived) fica
//    guardado com scope='instagram_login' e as chamadas Graph usam
//    graph.instagram.com. Requer, no dashboard da Meta, o URI de
//    redireccionamento registado no produto Instagram ("API setup with
//    Instagram login").
//
//  'unified' (original): Meta Unified Login (config_id) — enumera os
//    activos Instagram partilhados via /me/assigned_instagram_accounts;
//    token de utilizador Facebook, scope='unified_login', Graph em
//    graph.facebook.com. Depende da configuração guardada no dashboard
//    (Facebook Login for Business → Configurations).
//
// POST (com JWT do utilizador) inicia; GET é o callback de ambos.
import { createClient } from "npm:@supabase/supabase-js@2";

const GRAPH_VERSION = "v27.0";
const GRAPH = `https://graph.facebook.com/${GRAPH_VERSION}`;
const IG_GRAPH = "https://graph.instagram.com";
const IG_SCOPES = "instagram_business_basic,instagram_business_content_publish";
const APP_URL = (() => {
  let value = Deno.env.get("ANGOSOCIAL_APP_URL") ?? "https://angosocial.vercel.app";
  while (value.endsWith("/")) value = value.slice(0, -1);
  return value;
})();
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const APP_ID = Deno.env.get("META_APP_ID") ?? "";
const APP_SECRET = Deno.env.get("META_APP_SECRET") ?? "";
const CONFIG_ID = Deno.env.get("META_CONFIG_ID") ?? "";
const REDIRECT_URI = `${SUPABASE_URL}/functions/v1/meta-oauth`;
const ALLOWED_ORIGINS = new Set([APP_URL, "http://localhost:3000", "http://127.0.0.1:3000"]);
const GRAPH_HOSTS = new Set(["graph.facebook.com", "graph.instagram.com", "api.instagram.com"]);

const admin = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });
const json = (body: unknown, status = 200, origin?: string | null) => new Response(JSON.stringify(body), {
  status,
  headers: {
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
    "Access-Control-Allow-Origin": origin && ALLOWED_ORIGINS.has(origin) ? origin : APP_URL,
    "Access-Control-Allow-Headers": "authorization, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  },
});
const redirect = (params: Record<string, string>) => {
  const url = new URL(`${APP_URL}/ligacoes`);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  return Response.redirect(url, 303);
};

type Flow = "unified" | "instagram";

async function start(req: Request) {
  const authorization = req.headers.get("Authorization") ?? "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  if (!token) return json({ error: "sessão necessária" }, 401);
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) return json({ error: "sessão inválida" }, 401);

  let flow: Flow = "unified";
  try {
    const body = (await req.json().catch(() => ({}))) as { flow?: unknown };
    if (body?.flow === "instagram") flow = "instagram";
  } catch { /* corpo vazio = fluxo original */ }

  if (!APP_ID || !APP_SECRET || (flow === "unified" && !CONFIG_ID)) {
    return json({ error: "A configuração da app Meta ainda não está completa no servidor." }, 503);
  }
  const origin = req.headers.get("Origin");
  if (origin && !ALLOWED_ORIGINS.has(origin)) return json({ error: "origem não autorizada" }, 403, origin);

  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const state = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
  const { error: insertError } = await admin.from("meta_oauth_states").insert({ state, owner_id: data.user.id, expires_at: expiresAt, flow });
  if (insertError) return json({ error: "Não foi possível iniciar a ligação segura." }, 500);

  if (flow === "instagram") {
    const authUrl = new URL("https://www.instagram.com/oauth/authorize");
    authUrl.searchParams.set("client_id", APP_ID);
    authUrl.searchParams.set("redirect_uri", REDIRECT_URI);
    authUrl.searchParams.set("scope", IG_SCOPES);
    authUrl.searchParams.set("response_type", "code");
    authUrl.searchParams.set("state", state);
    return json({ url: authUrl.toString() });
  }

  const authUrl = new URL("https://www.facebook.com/dialog/oauth");
  authUrl.searchParams.set("client_id", APP_ID);
  authUrl.searchParams.set("config_id", CONFIG_ID);
  authUrl.searchParams.set("redirect_uri", REDIRECT_URI);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("override_default_response_type", "true");
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("prompt", "login");
  return json({ url: authUrl.toString() });
}

type IgAccount = { id: string; username?: string; name?: string; profile_picture_url?: string; followers_count?: number; media_count?: number; biography?: string };

function assertGraphUrl(url: URL) {
  if (url.protocol !== "https:" || !GRAPH_HOSTS.has(url.hostname)) throw new Error("host_graph_invalido");
}

async function graphJson(url: URL) {
  assertGraphUrl(url);
  const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(20000) });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof body?.error?.message === "string" ? body.error.message.slice(0, 240) : `Graph API ${response.status}`);
  return body;
}

async function postFormJson(url: URL, params: Record<string, string>) {
  assertGraphUrl(url);
  const response = await fetch(url, {
    method: "POST",
    redirect: "error",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(params).toString(),
    signal: AbortSignal.timeout(20000),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof body?.error?.message === "string" ? body.error.message.slice(0, 240) : `Graph API ${response.status}`);
  return body;
}

async function listAssignedInstagramAccounts(token: string): Promise<IgAccount[]> {
  const first = new URL(`${GRAPH}/me/assigned_instagram_accounts`);
  first.searchParams.set("fields", "id,username,name,profile_picture_url,followers_count,media_count,biography");
  first.searchParams.set("limit", "100");
  first.searchParams.set("access_token", token);
  const accounts: IgAccount[] = [];
  let next: URL | null = first;
  for (let page = 0; next && page < 10; page += 1) {
    const result = await graphJson(next);
    if (Array.isArray(result.data)) accounts.push(...result.data.filter((x: unknown) => x && typeof x === "object" && typeof (x as IgAccount).id === "string"));
    const rawNext = result.paging?.next;
    if (typeof rawNext !== "string") { next = null; continue; }
    try {
      const parsed = new URL(rawNext);
      next = parsed.protocol === "https:" && parsed.hostname === "graph.facebook.com" && parsed.pathname.startsWith(`/${GRAPH_VERSION}/`) ? parsed : null;
    } catch { next = null; }
  }
  return accounts;
}

/** Fluxo Instagram Login: troca o código, obtém token long-lived e o perfil. */
async function callbackInstagram(code: string, ownerId: string) {
  const exchangeUrl = new URL("https://api.instagram.com/oauth/access_token");
  const exchanged = await postFormJson(exchangeUrl, {
    client_id: APP_ID,
    client_secret: APP_SECRET,
    grant_type: "authorization_code",
    redirect_uri: REDIRECT_URI,
    code,
  });
  const shortToken = typeof exchanged.access_token === "string" ? exchanged.access_token : "";
  const userId = exchanged.user_id != null ? String(exchanged.user_id) : "";
  if (!shortToken || !userId) throw new Error("token_em_falta");

  const longUrl = new URL(`${IG_GRAPH}/access_token`);
  longUrl.searchParams.set("grant_type", "ig_exchange_token");
  longUrl.searchParams.set("client_secret", APP_SECRET);
  longUrl.searchParams.set("access_token", shortToken);
  const longLived = await graphJson(longUrl);
  const accessToken = typeof longLived.access_token === "string" ? longLived.access_token : "";
  if (!accessToken) throw new Error("token_em_falta");
  const expiresAt = typeof longLived.expires_in === "number" && longLived.expires_in > 0
    ? new Date(Date.now() + longLived.expires_in * 1000).toISOString()
    : null;

  const profileUrl = new URL(`${IG_GRAPH}/${encodeURIComponent(userId)}`);
  profileUrl.searchParams.set("fields", "id,username,account_type,biography,profile_picture_url,followers_count,media_count");
  profileUrl.searchParams.set("access_token", accessToken);
  const profile = await graphJson(profileUrl);
  const accountType = typeof profile.account_type === "string" ? profile.account_type : "";
  if (accountType && accountType !== "BUSINESS" && accountType !== "CREATOR") {
    return redirect({ meta: "error", reason: "conta_pessoal" });
  }

  const now = new Date().toISOString();
  const username = typeof profile.username === "string" ? profile.username : null;
  const row = {
    owner_id: ownerId,
    platform: "instagram",
    account_id: userId,
    username,
    page_name: username,
    access_token: accessToken,
    scope: "instagram_login",
    status: "ligado",
    token_expires_at: expiresAt,
    last_sync_at: now,
    metrics: { campos: { handle: username, display_name: username, followers: profile.followers_count ?? null, posts_count: profile.media_count ?? null, image_url: profile.profile_picture_url ?? null, bio: profile.biography ?? null, account_type: accountType || null }, posts: [], atualizado_em: now },
  };
  const { error: saveError } = await admin.from("social_accounts").upsert(row, { onConflict: "owner_id,platform,account_id" });
  if (saveError) throw new Error("guardar_conta_falhou");
  return redirect({ meta: "connected", accounts: "1" });
}

async function callback(req: Request) {
  const url = new URL(req.url);
  const state = url.searchParams.get("state") ?? "";
  const code = url.searchParams.get("code");
  if (!state || state.length !== 64) return redirect({ meta: "error", reason: "state_invalido" });
  const { data: stateRow } = await admin.from("meta_oauth_states").select("state, owner_id, expires_at, flow").eq("state", state).maybeSingle();
  if (!stateRow) return redirect({ meta: "error", reason: "estado_expirado" });
  await admin.from("meta_oauth_states").delete().eq("state", state);
  if (new Date(stateRow.expires_at).getTime() < Date.now()) return redirect({ meta: "error", reason: "estado_expirado" });
  if (url.searchParams.get("error")) return redirect({ meta: "cancelled" });
  if (!code) return redirect({ meta: "error", reason: "codigo_em_falta" });
  if (!APP_ID || !APP_SECRET) return redirect({ meta: "error", reason: "configuracao_em_falta" });

  if (stateRow.flow === "instagram") {
    try {
      return await callbackInstagram(code, stateRow.owner_id);
    } catch (error) {
      console.error("Instagram Login callback failed:", error instanceof Error ? error.message : "unknown");
      return redirect({ meta: "error", reason: "oauth_falhou" });
    }
  }

  if (!CONFIG_ID) return redirect({ meta: "error", reason: "configuracao_em_falta" });
  try {
    const exchange = new URL(`${GRAPH}/oauth/access_token`);
    exchange.searchParams.set("client_id", APP_ID);
    exchange.searchParams.set("client_secret", APP_SECRET);
    exchange.searchParams.set("redirect_uri", REDIRECT_URI);
    exchange.searchParams.set("code", code);
    const tokenData = await graphJson(exchange);
    if (typeof tokenData.access_token !== "string" || !tokenData.access_token) throw new Error("token_em_falta");
    const accessToken = tokenData.access_token as string;
    const accounts = await listAssignedInstagramAccounts(accessToken);
    if (!accounts.length) return redirect({ meta: "error", reason: "sem_contas_partilhadas" });

    const expiresAt = typeof tokenData.expires_in === "number" && tokenData.expires_in > 0 ? new Date(Date.now() + tokenData.expires_in * 1000).toISOString() : null;
    const now = new Date().toISOString();
    const rows = accounts.map((account) => ({
      owner_id: stateRow.owner_id,
      platform: "instagram",
      account_id: account.id,
      username: account.username ?? null,
      page_name: account.name ?? account.username ?? null,
      access_token: accessToken,
      scope: "unified_login",
      status: "ligado",
      token_expires_at: expiresAt,
      last_sync_at: now,
      metrics: { campos: { handle: account.username ?? null, display_name: account.name ?? null, followers: account.followers_count ?? null, posts_count: account.media_count ?? null, image_url: account.profile_picture_url ?? null, bio: account.biography ?? null }, posts: [], atualizado_em: now },
    }));
    const { error: saveError } = await admin.from("social_accounts").upsert(rows, { onConflict: "owner_id,platform,account_id" });
    if (saveError) throw new Error("guardar_conta_falhou");
    return redirect({ meta: "connected", accounts: String(rows.length) });
  } catch (error) {
    console.error("Unified Login callback failed:", error instanceof Error ? error.message : "unknown");
    return redirect({ meta: "error", reason: "oauth_falhou" });
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: { "Access-Control-Allow-Origin": ALLOWED_ORIGINS.has(req.headers.get("Origin") ?? "") ? req.headers.get("Origin")! : APP_URL, "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin" } });
  if (!SUPABASE_URL || !SERVICE_KEY) return json({ error: "serviço não configurado" }, 503);
  if (req.method === "GET") return callback(req);
  if (req.method === "POST") return start(req);
  return json({ error: "método não suportado" }, 405);
});
