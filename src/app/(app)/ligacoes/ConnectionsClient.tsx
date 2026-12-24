"use client";

import { useCallback, useEffect, useState } from "react";
import { Button, Card, Input } from "@/components/ui";
import { useToast } from "@/components/toast";
import { IconCheck, IconLink, IconTrash, IconUpload, IconZap } from "@/components/icons";
import { cn, formatDate } from "@/lib/utils";
import {
  socialDesligar,
  socialGuardar,
  socialOAuthStart,
  socialMetricas,
  socialPublico,
  socialStatus,
  type PublicRead,
  type SocialConta,
  type SocialStatus,
} from "@/lib/social";

const REDES = [
  { id: "instagram" as const, label: "Instagram", cor: "#E1306C" },
];

const STATUS_CACHE_PREFIX = "angosocial:socialStatus:";

/** Estado das ligações guardado nesta sessão de browser (por utilizador):
 *  revisitar a página pinta de imediato com o último estado conhecido e
 *  revalida em segundo plano (SWR) — sem esperar pela Edge Function. */
function readStatusCache(userId: string | null): SocialStatus | null {
  if (!userId) return null;
  try {
    const raw = sessionStorage.getItem(STATUS_CACHE_PREFIX + userId);
    return raw ? (JSON.parse(raw) as SocialStatus) : null;
  } catch {
    return null;
  }
}

function writeStatusCache(userId: string | null, status: SocialStatus) {
  if (!userId) return;
  try {
    sessionStorage.setItem(STATUS_CACHE_PREFIX + userId, JSON.stringify(status));
  } catch {
    /* browser sem storage / quota */
  }
}

export function ConnectionsClient({
  initialStatus,
  userId,
}: {
  initialStatus: SocialStatus | null;
  userId: string | null;
}) {
  const toast = useToast();
  // cache da sessão primeiro (instantâneo), depois o estado do servidor
  const [status, setStatus] = useState<SocialStatus | null>(
    () => readStatusCache(userId) ?? initialStatus
  );
  const [statusPending, setStatusPending] = useState<boolean>(
    () => readStatusCache(userId) === null && initialStatus === null
  );
  const [busy, setBusy] = useState<string | null>(null);
  const [url, setUrl] = useState("");
  const [leitura, setLeitura] = useState<PublicRead | null>(null);

  const carregar = useCallback(
    async (silent = false) => {
      try {
        const s = await socialStatus();
        setStatus(s);
        writeStatusCache(userId, s);
      } catch (err) {
        if (!silent) toast.push((err as Error).message, "error");
      } finally {
        setStatusPending(false);
      }
    },
    [toast, userId]
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const meta = params.get("meta");
    if (meta === "connected") toast.push("Autorização concluída. As contas disponíveis foram ligadas.");
    else if (meta === "cancelled") toast.push("A ligação foi cancelada na Meta.", "error");
    else if (meta === "error") {
      const reason = params.get("reason");
      if (reason === "conta_pessoal") {
        toast.push("Essa conta do Instagram ainda é pessoal. Muda-a para conta Profissional ou de Criador (Definições do Instagram) e tenta outra vez.", "error");
      } else if (reason === "sem_contas_partilhadas") {
        toast.push("Nenhuma conta Instagram foi partilhada na autorização. Escolhe a conta profissional a ligar e tenta outra vez.", "error");
      } else {
        toast.push("A Meta não concluiu a ligação. Verifica a configuração da app e tenta novamente.", "error");
      }
    }
    if (meta) window.history.replaceState({}, "", window.location.pathname);
    const frame = window.requestAnimationFrame(() => {
      if (initialStatus) {
        // estado fresco resolvido no servidor nesta navegação: só guardar
        writeStatusCache(userId, initialStatus);
        setStatusPending(false);
      } else {
        // revalida em silêncio se já mostrámos a cache da sessão
        void carregar(readStatusCache(userId) !== null);
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [carregar, toast, initialStatus, userId]);

  async function ligar(flow: "instagram" | "unified" = "unified") {
    setBusy(flow === "instagram" ? "oauth-ig" : "oauth");
    try {
      const url = await socialOAuthStart(flow);
      window.location.assign(url);
    } catch (err) {
      toast.push((err as Error).message, "error");
      setBusy(null);
    }
  }

  async function atualizar() {
    setBusy("metricas");
    try {
      const res = await socialMetricas();
      toast.push(res.ok ? "Métricas actualizadas a partir da Graph API." : "A Graph API não devolveu dados.", res.ok ? undefined : "error");
      await carregar();
    } catch (err) {
      toast.push((err as Error).message, "error");
    } finally {
      setBusy(null);
    }
  }

  async function desligar(id: string) {
    setBusy(id);
    try {
      await socialDesligar(id);
      toast.push("Conta removida (o token foi apagado).");
      await carregar();
    } catch (err) {
      toast.push((err as Error).message, "error");
    } finally {
      setBusy(null);
    }
  }

  async function lerPublico() {
    if (!/^https?:\/\//i.test(url.trim())) {
      toast.push("Cola um link completo (https://…).", "error");
      return;
    }
    setBusy("publico");
    setLeitura(null);
    try {
      setLeitura(await socialPublico(url.trim()));
    } catch (err) {
      toast.push((err as Error).message, "error");
    } finally {
      setBusy(null);
    }
  }

  async function guardarLeitura() {
    if (!leitura?.campos) return;
    setBusy("guardar");
    try {
      await socialGuardar({
        url: url.trim(),
        platform: leitura.campos.platform,
        campos: leitura.campos,
        posts: leitura.posts,
        metodo: leitura.metodo,
        bloqueado: Boolean(leitura.bloqueado),
      });
      toast.push("Leitura guardada como referência.");
    } catch (err) {
      toast.push((err as Error).message, "error");
    } finally {
      setBusy(null);
    }
  }

  // ainda sem estado (servidor falhou/timeout e cache vazia): esqueleto
  // honesto em vez do falso "nenhuma conta ligada" enquanto carrega
  if (!status && statusPending) {
    return (
      <div className="space-y-5" aria-hidden="true">
        <Card className="p-4">
          <div className="h-10 rounded bg-surface-2 animate-pulse" />
        </Card>
        <div className="grid gap-4 md:grid-cols-2">
          {[0, 1].map((i) => (
            <Card key={i} className="space-y-3 p-5">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-lg bg-surface-2 animate-pulse" />
                <div className="space-y-1.5">
                  <div className="h-4 w-28 rounded bg-surface-2 animate-pulse" />
                  <div className="h-3 w-36 rounded bg-surface-2 animate-pulse" />
                </div>
              </div>
              <div className="space-y-2 rounded-xl border border-dashed border-border p-3">
                <div className="h-3 w-32 rounded bg-surface-2 animate-pulse" />
                <div className="h-8 w-48 rounded-lg bg-surface-2 animate-pulse" />
              </div>
            </Card>
          ))}
        </div>
        <Card className="p-5">
          <div className="h-24 rounded bg-surface-2 animate-pulse" />
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <Card className="border-primary/40 bg-primary-soft/40 p-4">
        <p className="text-[12px] leading-relaxed text-ink-2">
          <b className="text-ink">O que é real aqui:</b> a autorização da Meta é feita por OAuth. Os tokens individuais são guardados no servidor e nunca são apresentados no browser. As métricas só são consultadas para contas que autorizaste; a leitura pública de perfis pode ser bloqueada pelas próprias redes.
        </p>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {REDES.map((rede) => {
          const contas = (status?.contas ?? []).filter((c) => c.platform === rede.id);
          return (
            <Card key={rede.id} className="space-y-3 p-5">
              <div className="flex items-center gap-2.5">
                <span
                  className="grid h-9 w-9 place-items-center rounded-lg text-sm font-extrabold text-white"
                  style={{ backgroundColor: rede.cor }}
                >
                  {rede.label.charAt(0)}
                </span>
                <div>
                  <h2 className="text-[15px] font-extrabold">{rede.label}</h2>
                  <p className="text-[11px] text-ink-2">
                    {contas.length ? `${contas.length} conta(s) ligada(s)` : "nenhuma conta ligada"}
                  </p>
                </div>
              </div>

              {contas.map((conta: SocialConta) => {
                const campos = (conta.metrics?.campos ?? {}) as Record<string, unknown>;
                return (
                  <div key={conta.id} className="rounded-xl border border-border p-3">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-[13px] font-extrabold">
                        {conta.page_name ?? conta.username ?? conta.account_id}
                      </span>
                      <span
                        className={cn(
                          "ml-auto rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase",
                          conta.status === "ligado" ? "bg-ok/10 text-ok" : "bg-bad/10 text-bad"
                        )}
                      >
                        {conta.status}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-ink-2">
                      {String(campos.handle ?? conta.username ?? "—")}
                      {campos.followers ? ` · ${Number(campos.followers).toLocaleString("pt-PT")} seguidores` : ""}
                      {conta.last_sync_at ? ` · lido em ${formatDate(conta.last_sync_at)}` : ""}
                    </p>
                    <div className="mt-2 flex gap-2">
                      <Button size="sm" variant="secondary" onClick={atualizar} disabled={busy === "metricas"}>
                        <IconZap width={13} height={13} /> Actualizar métricas
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => desligar(conta.id)} disabled={busy === conta.id}>
                        <IconTrash width={13} height={13} /> Desligar
                      </Button>
                    </div>
                  </div>
                );
              })}

              <div className="space-y-2 rounded-xl border border-dashed border-border p-3">
                <p className="text-[11px] font-extrabold uppercase tracking-widest text-ink-2">Ligação segura</p>
                <p className="text-xs leading-relaxed text-ink-2">
                  Autoriza directamente com o Instagram (recomendado — não precisa de conta
                  Facebook) ou via conta Meta. Não coles tokens nem palavras-passe nesta página.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    onClick={() => ligar("instagram")}
                    disabled={busy !== null || !status?.oauth_configurado}
                  >
                    <IconLink width={13} height={13} />
                    {busy === "oauth-ig" ? "A encaminhar…" : "Ligar com Instagram"}
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => ligar("unified")}
                    disabled={busy !== null || !status?.oauth_configurado}
                  >
                    <IconLink width={13} height={13} />
                    {busy === "oauth" ? "A encaminhar…" : "Ligar via conta Meta"}
                  </Button>
                </div>
                {!status?.oauth_configurado && (
                  <p className="text-[11px] text-ink-2">A ligação ainda não está configurada pelo administrador.</p>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      <Card className="space-y-3 p-5">
        <h2 className="text-[15px] font-extrabold">Como funciona a autorização</h2>
        <ol className="list-inside list-decimal space-y-1.5 text-[12px] leading-relaxed text-ink-2">
          <li>Inicia sessão na Meta e escolhe a conta profissional do Instagram que queres partilhar através do portefólio empresarial.</li>
          <li>Este fluxo Unified Login não exige uma Página do Facebook; só enumera activos Instagram que autorizaste a partilhar.</li>
          <li>O AngoSocial recebe apenas os activos e permissões autorizados e guarda o token no servidor, separado por utilizador.</li>
          <li>Para ligar contas de clientes fora da equipa de teste, a app Meta tem de obter os acessos e a revisão exigidos pela Meta.</li>
        </ol>
        <p className="text-[11px] text-ink-2">
          Estado da configuração: {status?.oauth_configurado ? <b className="text-ok">OAuth configurado</b> : <b className="text-[#92400E]">aguarda configuração do administrador</b>}.
          {" "}{status?.nota}
        </p>
      </Card>

      <Card className="space-y-3 p-5">
        <h2 className="text-[15px] font-extrabold">Ler uma página pública</h2>
        <p className="text-[12px] leading-relaxed text-ink-2">
          Cola o link de um perfil ou página. A app tenta ler as meta tags públicas (nome, bio, seguidores) — sem login e
          sem chaves. Se a rede bloquear, verás a razão exacta.
        </p>
        <div className="flex flex-wrap gap-2">
          <Input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://www.instagram.com/…"
            className="h-9 min-w-[240px] flex-1 text-[12px]"
          />
          <Button size="sm" onClick={lerPublico} disabled={busy === "publico"}>
            <IconUpload width={13} height={13} /> {busy === "publico" ? "A ler…" : "Ler página"}
          </Button>
          {leitura?.campos && (
            <Button size="sm" variant="secondary" onClick={guardarLeitura} disabled={busy === "guardar"}>
              <IconCheck width={13} height={13} /> Guardar referência
            </Button>
          )}
        </div>

        {leitura && (
          <div className="rounded-xl border border-border bg-surface-2/40 p-3 text-[12px]">
            <p className="font-extrabold">
              {leitura.campos?.display_name ?? leitura.campos?.handle ?? "sem nome"}
              {leitura.campos?.followers ? ` · ${leitura.campos.followers.toLocaleString("pt-PT")} seguidores` : ""}
            </p>
            {leitura.campos?.bio && <p className="mt-1 whitespace-pre-wrap text-ink-2">{leitura.campos.bio}</p>}
            <ul className="mt-2 space-y-1 text-[11px] text-ink-2">
              {leitura.avisos.map((a) => (
                <li key={a}>• {a}</li>
              ))}
            </ul>
            <p className="mt-2 text-[10px] uppercase tracking-widest text-ink-2">
              método {leitura.metodo} · {leitura.posts.length} publicações lidas
            </p>
          </div>
        )}
      </Card>

      <Card className="p-5">
        <h2 className="text-[15px] font-extrabold">Publicação automática</h2>
        <p className="mt-1 text-[12px] leading-relaxed text-ink-2">
          Já podes publicar no Instagram a partir do editor (tab «Legenda») e da lista de
          conteúdos — com a conta ligada acima, o AngoSocial renderiza a imagem, guarda-a
          publicamente e publica pela Graph API com o token que só vive no servidor. Para
          publicar sozinho à hora agendada, usa «Publicar automaticamente» com a data
          escolhida: a imagem fica guardada nesse momento e sai à hora marcada, mesmo com
          o telemóvel desligado.
        </p>
        <p className="mt-1.5 text-[12px] leading-relaxed text-ink-2">
          A Meta exige a permissão{" "}
          <code className="rounded bg-surface-2 px-1">instagram_content_publish</code> aprovada
          na configuração de Unified Login da app; contas com papel na app Meta funcionam
          antes da revisão, as restantes só depois da aprovação. Se a publicação falhar, o
          motivo exacto fica registado na publicação (editor e lista de conteúdos).
        </p>
      </Card>
    </div>
  );
}
