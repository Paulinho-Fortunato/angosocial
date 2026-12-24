import { createClient } from "@/lib/supabase/client";
import { renderToBlob } from "./export-image";
import { socialPublicar } from "./social";
import type { CanvasDoc } from "./types";

/**
 * Publicação no Instagram a partir do browser:
 *
 * A Graph API publica a partir de URLs de imagem **públicos** (não
 * aceita uploads directos nem data URLs), por isso o fluxo é:
 *  1. renderizar cada página do design (renderToBlob, como no export);
 *  2. guardar os JPGs no bucket público `published-media`, na pasta do
 *     utilizador, e guardar as URLs em `posts.media_urls`;
 *  3. chamar a Edge Function `social-publish`, que cria o conteúdo na
 *     API da Meta com o token guardado no servidor e marca a
 *     publicação como publicada.
 *
 * Para agendamentos automáticos o passo 2 acontece quando se activa o
 * agendamento (a imagem publicada é a desse momento) e o passo 3 corre
 * pelo pg_cron (acção `publicar-agendados` da mesma função) à hora
 * marcada — o servidor não tem browser para renderizar depois.
 */

export const PUBLISH_BUCKET = "published-media";

export type PublishSource = {
  id: string;
  width: number;
  height: number;
  pages?: CanvasDoc[] | null;
  canvas?: CanvasDoc | null;
};

function friendlyDbError(message: string): string {
  // coluna ainda não existe (migração por aplicar) — mensagem accionável
  if (/media_urls|published_at|publish_error/.test(message)) {
    return "A base de dados ainda não foi actualizada para publicação automática. Aplica a migração 202612240004_auto_publish e tenta outra vez.";
  }
  return message;
}

/** Renderiza as páginas e guarda os JPGs públicos; devolve as URLs. */
export async function uploadPostMedia(post: PublishSource): Promise<string[]> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Sessão expirada. Entra outra vez.");

  const pages = post.pages?.length ? post.pages : post.canvas ? [post.canvas] : [];
  if (!pages.length) throw new Error("Esta publicação não tem páginas para publicar.");

  const stamp = Date.now();
  const urls: string[] = [];
  for (let i = 0; i < pages.length; i++) {
    const blob = await renderToBlob(pages[i], post.width, post.height, "jpg", 0.92);
    const path = `${user.id}/${post.id}/${stamp}-${i}.jpg`;
    const { error } = await supabase.storage
      .from(PUBLISH_BUCKET)
      .upload(path, blob, { contentType: "image/jpeg", upsert: true });
    if (error) {
      throw new Error(
        `Não foi possível guardar a imagem ${i + 1} para publicação: ${error.message}`
      );
    }
    urls.push(supabase.storage.from(PUBLISH_BUCKET).getPublicUrl(path).data.publicUrl);
  }
  return urls;
}

/** Guarda as URLs renderizadas na publicação (posts.media_urls). */
export async function savePostMedia(postId: string, urls: string[]): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("posts")
    .update({ media_urls: urls })
    .eq("id", postId);
  if (error) throw new Error(friendlyDbError(error.message));
}

/**
 * Publica já: renderiza, guarda as imagens e pede a publicação.
 * Devolve o id/permalink do conteúdo criado no Instagram.
 */
export async function publishPostNow(
  post: PublishSource
): Promise<{ media_id?: string; permalink?: string }> {
  const urls = await uploadPostMedia(post);
  await savePostMedia(post.id, urls);
  const res = await socialPublicar(post.id);
  return { media_id: res.media_id, permalink: res.permalink };
}
