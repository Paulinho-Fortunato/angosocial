// social-publish — publicação no Instagram (Graph API) de conteúdos do AngoSocial.
//
// Acções:
//   publicar { post_id, account_id? }   (JWT do utilizador; verify_jwt desligado
//                                        na gateway e validado aqui à mão, como
//                                        em meta-oauth, para a mesma função
//                                        poder receber o disparo do cron)
//   publicar-agendados { }              (header x-cron-secret == SOCIAL_CRON_SECRET;
//                                        chamado pelo pg_cron de minuto em minuto)
//
// Fluxo: a publicação tem as URLs públicas das imagens renderizadas em
// posts.media_urls (bucket público `published-media`, preenchido pelo
// browser — ver src/lib/publish.ts). Esta função cria o media container
// (single ou carrossel), espera o processamento, publica com o token
// guardado em social_accounts (nunca devolvido ao browser) e marca a
// publicação: status=publicada, published_at, published_media_id.
// Em erro grava posts.publish_error com mensagem pronta a mostrar.
import { createClient } from "npm:@supabase/supabase-js@2";

const GRAPH = "https://graph.facebook.com/v27.0";
const IG_GRAPH = "https://graph.instagram.com";
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-cron-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Account = {
  id: string;
  account_id: string;
  access_token: string | null;
  token_expires_at: string | null;
  username: string | null;
  scope: string | null;
};
type PostRow = {
  id: string;
  owner_id: string;
  title: string | null;
  caption: string | null;
  hashtags: string | null;
  first_comment: string | null;
  media_urls: unknown;
  status: string;
  scheduled_at: string | null;
};

const POST_COLS =
  "id, owner_id, title, caption, hashtags, first_comment, media_urls, status, scheduled_at";

/** Traduções accionáveis dos erros típicos da Graph API (PT, prontas a mostrar). */
function friendly(message: string, code?: number): string {
  const m = message.toLowerCase();
  if (
    code === 190 ||
    m.includes("access token") ||
    m.includes("oauth") ||
    m.includes("session has expired")
  ) {
    return "A ligação ao Instagram expirou ou é inválida. Liga outra vez em «Ligações».";
  }
  if (
    code === 10 ||
    m.includes("permission") ||
    m.includes("publishing") ||
    m.includes("instagram_business_content_publish") ||
    m.includes("not authorized")
  ) {
    return (
      "A Meta não autorizou esta app a publicar (permissão de publicação em falta ou revisão pendente). " +
      "O administrador da app Meta precisa de dar a permissão instagram_business_content_publish à configuração de login da app e submeter a app a revisão para contas fora dos papéis da app." +
      (message ? ` (${message.slice(0, 160)})` : "")
    );
  }
  if (m.includes("media") || m.includes("image_url") || m.includes("url")) {
    return `A Meta não conseguiu ler/processar a imagem pública da publicação. (${message.slice(0, 160)})`;
  }
  return message.slice(0, 240) || "A Meta recusou a publicação.";
}

async function graphCall(
  path: string,
  params: Record<string, string>,
  token: string,
  base: string = GRAPH
): Promise<Record<string, unknown>> {
  const res = await fetch(`${base}/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ ...params, access_token: token }).toString(),
    signal: AbortSignal.timeout(30000),
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, any>;
  if (!res.ok || data?.error) {
    const e = data?.error ?? {};
    throw Object.assign(new Error(String(e.message ?? `Graph API ${res.status}`)), {
      code: typeof e.code === "number" ? e.code : undefined,
    });
  }
  return data;
}

async function graphGet(
  path: string,
  token: string,
  fields: string,
  base: string = GRAPH
): Promise<Record<string, any>> {
  const url = new URL(`${base}/${path}`);
  url.searchParams.set("fields", fields);
  url.searchParams.set("access_token", token);
  const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
  const data = (await res.json().catch(() => ({}))) as Record<string, any>;
  if (!res.ok || data?.error) {
    const e = data?.error ?? {};
    throw Object.assign(new Error(String(e.message ?? `Graph API ${res.status}`)), {
      code: typeof e.code === "number" ? e.code : undefined,
    });
  }
  return data;
}

async function waitFinished(id: string, token: string, base: string = GRAPH) {
  for (let i = 0; i < 12; i++) {
    const d = await graphGet(id, token, "status_code", base);
    if (d.status_code === "FINISHED") return;
    if (d.status_code === "ERROR") throw new Error("A Meta falhou ao processar a imagem.");
    await sleep(2000);
  }
  throw new Error("A Meta não terminou de processar a imagem a tempo. Tenta outra vez.");
}

function composeCaption(post: PostRow): string {
  const parts = [post.caption?.trim() ?? "", post.hashtags?.trim() ?? ""].filter(Boolean);
  return parts.join("\n\n").slice(0, 2200);
}

function mediaUrlsOf(post: PostRow): string[] {
  if (!Array.isArray(post.media_urls)) return [];
  return post.media_urls
    .filter((u): u is string => typeof u === "string" && /^https:\/\//i.test(u))
    .slice(0, 20);
}

async function publishToInstagram(post: PostRow, account: Account) {
  const urls = mediaUrlsOf(post);
  if (!urls.length) throw new Error("sem_imagem_guardada");
  const token = account.access_token as string;
  // Contas ligadas com login directo do Instagram usam graph.instagram.com;
  // as do Unified Login usam graph.facebook.com/v27.0 (mesmos endpoints).
  const base = account.scope === "instagram_login" ? IG_GRAPH : GRAPH;
  const caption = composeCaption(post);
  let containerId: string;

  if (urls.length === 1) {
    const c = await graphCall(
      `${account.account_id}/media`,
      { image_url: urls[0], caption },
      token,
      base
    );
    containerId = String(c.id);
    await waitFinished(containerId, token, base);
  } else {
    const childIds: string[] = [];
    for (const u of urls) {
      const c = await graphCall(
        `${account.account_id}/media`,
        { image_url: u, is_carousel_item: "true" },
        token,
        base
      );
      childIds.push(String(c.id));
    }
    const pending = new Set(childIds);
    for (let round = 0; round < 10 && pending.size; round++) {
      for (const id of [...pending]) {
        const d = await graphGet(id, token, "status_code", base);
        if (d.status_code === "FINISHED") pending.delete(id);
        else if (d.status_code === "ERROR") {
          throw new Error("A Meta falhou ao processar uma imagem do carrossel.");
        }
      }
      if (pending.size) await sleep(2000);
    }
    if (pending.size) {
      throw new Error("A Meta não terminou de processar as imagens a tempo. Tenta outra vez.");
    }
    const c = await graphCall(
      `${account.account_id}/media`,
      { media_type: "CAROUSEL", children: childIds.join(","), caption },
      token,
      base
    );
    containerId = String(c.id);
    await waitFinished(containerId, token, base);
  }

  const published = await graphCall(
    `${account.account_id}/media_publish`,
    { creation_id: containerId },
    token,
    base
  );
  const mediaId = String(published.id);

  let permalink: string | undefined;
  try {
    const d = await graphGet(mediaId, token, "permalink", base);
    if (typeof d.permalink === "string") permalink = d.permalink;
  } catch {
    /* permalink é um extra: nunca falha a publicação */
  }
  if (post.first_comment?.trim()) {
    try {
      await graphCall(
        `${mediaId}/comments`,
        { message: post.first_comment.trim().slice(0, 2200) },
        token,
        base
      );
    } catch {
      /* primeiro comentário é best-effort */
    }
  }
  return { media_id: mediaId, permalink };
}

type Admin = ReturnType<typeof createClient>;

async function findAccount(
  admin: Admin,
  ownerId: string,
  accountId?: string
): Promise<Account> {
  let q = admin
    .from("social_accounts")
    .select("id, account_id, access_token, token_expires_at, username, scope")
    .eq("owner_id", ownerId)
    .eq("platform", "instagram")
    .eq("status", "ligado")
    .order("created_at", { ascending: false })
    .limit(1);
  if (accountId) q = q.eq("id", accountId);
  const { data, error } = await q.maybeSingle();
  if (error) throw new Error("Não foi possível carregar a conta ligada do Instagram.");
  if (!data) {
    throw new Error("Não há nenhuma conta Instagram ligada. Liga a tua conta em «Ligações» e tenta outra vez.");
  }
  const account = data as Account;
  if (!account.access_token) {
    throw new Error("A conta ligada não tem token válido. Liga outra vez em «Ligações».");
  }
  if (account.token_expires_at && new Date(account.token_expires_at).getTime() < Date.now()) {
    await admin.from("social_accounts").update({ status: "expirado" }).eq("id", account.id);
    throw new Error("A ligação ao Instagram expirou. Liga outra vez em «Ligações».");
  }
  return account;
}

async function recordError(admin: Admin, postId: string, message: string) {
  // best-effort: se as colunas novas ainda não existirem, ignora
  await admin
    .from("posts")
    .update({ publish_error: message.slice(0, 300) })
    .eq("id", postId)
    .then(() => undefined, () => undefined);
}

/** Publica um registo já carregado; actualiza a BD e devolve o resultado. */
async function publishRecord(
  admin: Admin,
  post: PostRow,
  accountId?: string
): Promise<{ post_id: string; ok: boolean; error?: string; media_id?: string; permalink?: string }> {
  try {
    if (!mediaUrlsOf(post).length) {
      const msg =
        "Sem imagem guardada para publicar. Abre a publicação no editor e toca em «Publicar agora no Instagram» (ou activa o agendamento automático outra vez).";
      await recordError(admin, post.id, msg);
      return { post_id: post.id, ok: false, error: msg };
    }
    const account = await findAccount(admin, post.owner_id, accountId);
    const res = await publishToInstagram(post, account);
    const { error: updErr } = await admin
      .from("posts")
      .update({
        status: "publicada",
        published_at: new Date().toISOString(),
        published_media_id: res.media_id,
        publish_error: null,
        scheduled_at: null,
      })
      .eq("id", post.id);
    if (updErr) {
      // publicado na Meta mas a BD local falhou — avisar sem perder o id
      console.error("social-publish: update falhou após publicar", updErr.message);
    }
    return { post_id: post.id, ok: true, media_id: res.media_id, permalink: res.permalink };
  } catch (err) {
    const raw = err instanceof Error ? err.message : "falha";
    const msg =
      raw === "sem_imagem_guardada"
        ? "Sem imagem guardada para publicar. Abre a publicação no editor e publica/guarda outra vez."
        : friendly(raw, (err as { code?: number })?.code);
    await recordError(admin, post.id, msg);
    return { post_id: post.id, ok: false, error: msg };
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "método não suportado" }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!supabaseUrl || !serviceKey) return json({ error: "serviço não configurado" }, 503);

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false },
  });
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: "corpo inválido" }, 400);
  }
  const action = String(body.action ?? "");

  if (action === "publicar-agendados") {
    const secret = Deno.env.get("SOCIAL_CRON_SECRET") ?? "";
    if (!secret) return json({ error: "cron não configurado no servidor" }, 503);
    if ((req.headers.get("x-cron-secret") ?? "") !== secret) {
      return json({ error: "não autorizado" }, 401);
    }
    const { data: due, error } = await admin
      .from("posts")
      .select(POST_COLS)
      .eq("status", "agendada")
      .not("scheduled_at", "is", null)
      .lte("scheduled_at", new Date().toISOString())
      .order("scheduled_at", { ascending: true })
      .limit(10);
    if (error) {
      return json(
        { error: `base de dados não preparada para publicação automática: ${error.message}` },
        500
      );
    }
    const resultados = [];
    for (const post of (due ?? []) as unknown as PostRow[]) {
      resultados.push(await publishRecord(admin, post));
    }
    return json({ ok: true, resultados });
  }

  if (action === "publicar") {
    const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    if (!jwt) return json({ error: "sessão necessária" }, 401);
    const { data: auth, error: authError } = await admin.auth.getUser(jwt);
    if (authError || !auth.user) return json({ error: "sessão inválida" }, 401);

    const postId = String(body.post_id ?? "");
    if (!postId) return json({ error: "falta o post_id" }, 400);
    const { data: post, error: postError } = await admin
      .from("posts")
      .select(POST_COLS)
      .eq("id", postId)
      .eq("owner_id", auth.user.id)
      .maybeSingle();
    if (postError) {
      return json(
        {
          error:
            "A base de dados ainda não foi actualizada para publicação automática (aplica a migração 202612240004_auto_publish).",
          code: "sem_colunas",
        },
        500
      );
    }
    if (!post) return json({ error: "Publicação não encontrada." }, 404);

    const result = await publishRecord(
      admin,
      post as unknown as PostRow,
      body.account_id ? String(body.account_id) : undefined
    );
    if (!result.ok) {
      return json({ ok: false, error: result.error, code: "publicacao_falhou" }, 422);
    }
    return json({ ok: true, media_id: result.media_id, permalink: result.permalink });
  }

  return json({ error: "acção desconhecida" }, 400);
});
