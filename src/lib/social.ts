"use client";

import { createClient } from "@/lib/supabase/client";

/**
 * Cliente da Edge Function `social-import`.
 * Tudo o que toca em tokens acontece no servidor; o browser só recebe números
 * públicos e metadados. Nenhum token é devolvido por esta API.
 */
export type SocialConta = {
  id: string;
  platform: "instagram" | "facebook";
  /** 'instagram_login' (login directo) ou 'unified_login' (via Meta). */
  scope?: string | null;
  account_id: string;
  username: string | null;
  page_name: string | null;
  status: "ligado" | "expirado" | "desligado" | "erro";
  token_expires_at: string | null;
  last_sync_at: string | null;
  metrics: {
    campos?: Record<string, unknown>;
    posts?: SocialPost[];
    atualizado_em?: string;
  } | null;
};

export type SocialPost = {
  id: string;
  texto: string;
  tipo?: string;
  link?: string;
  data?: string;
  gostos?: number;
  comentarios?: number;
  partilhas?: number;
};

export type SocialCampos = {
  platform?: string;
  url?: string;
  handle?: string | null;
  display_name?: string | null;
  bio?: string | null;
  followers?: number | null;
  posts_count?: number | null;
  image_url?: string | null;
  account_id?: string | null;
  link?: string | null;
  final_url?: string;
};

export type PublicRead = {
  ok: boolean;
  metodo: "meta-tags" | "graph";
  bloqueado?: boolean;
  http_status?: number;
  campos: SocialCampos | null;
  posts: SocialPost[];
  avisos: string[];
  code?: string;
};

export type SocialStatus = {
  oauth_configurado: boolean;
  versao_graph: string;
  contas: SocialConta[];
  nota: string;
};

async function call<T>(
  body: Record<string, unknown>,
  fnSlug = "social-import"
): Promise<T> {
  const supabase = createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) throw Object.assign(new Error("Sessão expirada. Entra outra vez."), { code: "sem_sessao" });

  const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/${fnSlug}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw Object.assign(new Error(String((data as { error?: string }).error ?? `falha ${res.status}`)), {
      code: (data as { code?: string }).code ?? `http_${res.status}`,
      detail: data,
    });
  }
  return data as T;
}

export const socialStatus = () => call<SocialStatus>({ action: "status" });

export const socialPublico = (url: string) => call<PublicRead>({ action: "publico", url });

export async function socialOAuthStart(flow: "instagram" | "unified" = "unified") {
  const supabase = createClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Sessão expirada. Entra outra vez.");
  const response = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/meta-oauth`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ flow }),
    cache: "no-store",
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || typeof data.url !== "string") {
    throw new Error(String(data.error ?? "Não foi possível iniciar a ligação à Meta."));
  }
  return data.url as string;
}

export const socialMetricas = () =>
  call<{ ok: boolean; resultados: PublicRead[] }>({ action: "metricas" });

/** Publica já a publicação no Instagram (Edge Function social-publish:
 *  usa o token guardado no servidor; requer media_urls já guardados
 *  na BD — ver src/lib/publish.ts). Erros da função chegam como
 *  mensagens prontas a mostrar ao utilizador. */
export const socialPublicar = (postId: string) =>
  call<{ ok: boolean; media_id?: string; permalink?: string }>(
    { action: "publicar", post_id: postId },
    "social-publish"
  );

export const socialDesligar = (id: string) => call<{ ok: boolean }>({ action: "desligar", id });

export const socialGuardar = (payload: {
  url: string;
  competitorId?: string | null;
  platform?: string;
  campos: SocialCampos;
  posts?: SocialPost[];
  metodo?: string;
  bloqueado?: boolean;
}) => call<{ ok: boolean; snapshot: { id: string; fetched_at: string } }>({ action: "guardar", ...payload });

export const platformOf = (url: string): "instagram" | "facebook" | "outro" =>
  /instagram\.com/i.test(url) ? "instagram" : /facebook\.com|fb\.com/i.test(url) ? "facebook" : "outro";

/** Resumo dos posts guardados, para o prompt da análise de concorrência. */
export function resumoSnapshot(campos: SocialCampos | null, posts: SocialPost[]) {
  if (!campos) return "";
  const partes = [
    campos.handle ? `@${String(campos.handle).replace(/^@/, "")}` : "",
    campos.followers ? `${campos.followers} seguidores` : "",
    campos.posts_count ? `${campos.posts_count} publicações` : "",
    campos.bio ? `bio: ${campos.bio}` : "",
  ].filter(Boolean);
  const top = [...posts]
    .sort((a, b) => (b.gostos ?? 0) - (a.gostos ?? 0))
    .slice(0, 4)
    .map((p) => `  · ${String(p.texto ?? "").slice(0, 140)} (${p.gostos ?? 0} gostos)`);
  return [partes.join(" · "), top.length ? `  publicações em destaque:\n${top.join("\n")}` : ""]
    .filter(Boolean)
    .join("\n");
}
