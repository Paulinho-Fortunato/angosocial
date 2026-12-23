"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, Input } from "@/components/ui";
import { useToast } from "@/components/toast";
import { IconGlobe, IconCheck, IconUpload } from "@/components/icons";
import { createClient } from "@/lib/supabase/client";
import { formatDate } from "@/lib/utils";
import { socialGuardar, socialPublico, type PublicRead, type SocialCampos } from "@/lib/social";

export type Snapshot = {
  id: string;
  competitor_id: string | null;
  platform: string;
  url: string;
  handle: string | null;
  display_name: string | null;
  bio: string | null;
  followers: number | null;
  posts_count: number | null;
  metodo: string;
  bloqueado: boolean;
  posts: { texto?: string; gostos?: number }[] | null;
  fetched_at: string;
};

type Alvo = { id: string; name: string; handle: string | null; reference_url: string | null };

export function SocialImport({
  competitors,
  snapshots,
}: {
  competitors: Alvo[];
  snapshots: Snapshot[];
}) {
  const router = useRouter();
  const toast = useToast();
  const [alvo, setAlvo] = useState<string>(competitors[0]?.id ?? "");
  const [url, setUrl] = useState<string>(competitors[0]?.reference_url ?? "");
  const [leitura, setLeitura] = useState<PublicRead | null>(null);
  const [handle, setHandle] = useState("");
  const [followers, setFollowers] = useState("");
  const [bio, setBio] = useState("");
  const [postsTexto, setPostsTexto] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const escolhido = useMemo(() => competitors.find((c) => c.id === alvo) ?? null, [alvo, competitors]);

  function mudarAlvo(id: string) {
    setAlvo(id);
    const c = competitors.find((x) => x.id === id);
    setUrl(c?.reference_url ?? "");
    setLeitura(null);
  }

  async function ler() {
    if (!/^https?:\/\//i.test(url.trim())) {
      toast.push("Cola um link completo (https://…).", "error");
      return;
    }
    setBusy("ler");
    setLeitura(null);
    try {
      const res = await socialPublico(url.trim());
      setLeitura(res);
      setHandle(res.campos?.handle ?? "");
      setFollowers(res.campos?.followers ? String(res.campos.followers) : "");
      setBio(res.campos?.bio ?? "");
      toast.push(
        res.bloqueado
          ? "A rede bloqueou a leitura pública — preenche à mão o que vês na app."
          : "Página lida. Confirma os campos antes de guardar.",
        res.bloqueado ? "error" : undefined
      );
    } catch (err) {
      toast.push((err as Error).message, "error");
    } finally {
      setBusy(null);
    }
  }

  async function guardar() {
    setBusy("guardar");
    try {
      const campos: SocialCampos = {
        platform: leitura?.campos?.platform,
        url: url.trim(),
        handle: handle.trim() || null,
        display_name: leitura?.campos?.display_name ?? escolhido?.name ?? null,
        bio: bio.trim() || null,
        followers: followers ? Number(followers.replace(/[^\d]/g, "")) : null,
        posts_count: leitura?.campos?.posts_count ?? null,
        image_url: leitura?.campos?.image_url ?? null,
      };
      const postsManuais = postsTexto
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)
        .map((texto, i) => ({ id: `manual-${i}`, texto, tipo: "observado", gostos: 0 }));
      await socialGuardar({
        url: url.trim(),
        competitorId: alvo || null,
        platform: campos.platform,
        campos,
        posts: [...(leitura?.posts ?? []), ...postsManuais],
        metodo: leitura?.metodo ?? "manual",
        bloqueado: Boolean(leitura?.bloqueado),
      });

      if (alvo) {
        const supabase = createClient();
        const { error } = await supabase
          .from("competitors")
          .update({
            handle: handle.trim() || escolhido?.handle || null,
            reference_url: url.trim(),
            last_reviewed: new Date().toISOString().slice(0, 10),
          })
          .eq("id", alvo);
        if (error) toast.push(`Snapshot guardado, mas o concorrente não foi actualizado: ${error.message}`, "error");
      }

      toast.push("Snapshot guardado — a análise já pode usar estes dados.");
      setPostsTexto("");
      router.refresh();
    } catch (err) {
      toast.push((err as Error).message, "error");
    } finally {
      setBusy(null);
    }
  }

  const porConcorrente = useMemo(() => {
    const map: Record<string, Snapshot[]> = {};
    for (const s of snapshots) {
      if (!s.competitor_id) continue;
      (map[s.competitor_id] ??= []).push(s);
    }
    return map;
  }, [snapshots]);

  return (
    <Card className="space-y-4 p-5">
      <div className="flex flex-wrap items-center gap-2">
        <IconGlobe width={16} height={16} className="text-primary" />
        <h2 className="text-[15px] font-extrabold">Importar do Instagram / Facebook</h2>
        <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-widest text-ink-2">
          scraping público + Graph API
        </span>
      </div>
      <p className="text-[12px] leading-relaxed text-ink-2">
        Cola o link do perfil do concorrente. A app tenta ler a página pública (meta tags: nome, bio, seguidores). O
        Instagram e o Facebook bloqueiam quase sempre pedidos sem sessão — nesse caso preenche tu os números que vês na
        app, e o snapshot fica registado com o método e a data. Para métricas oficiais das tuas próprias contas, usa a página{" "}
        <a href="/ligacoes" className="font-bold text-primary underline">
          Ligações
        </a>
        ; essa autorização não dá acesso a métricas privadas dos concorrentes.
      </p>

      <div className="grid gap-2 md:grid-cols-[220px_1fr_auto]">
        <select
          value={alvo}
          onChange={(e) => mudarAlvo(e.target.value)}
          className="h-9 rounded-[10px] border border-border bg-surface px-2 text-[12px] font-bold"
        >
          <option value="">— só referência (sem concorrente) —</option>
          {competitors.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <Input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://www.instagram.com/marca_concorrente/"
          className="h-9 text-[12px]"
        />
        <Button size="sm" onClick={ler} disabled={busy === "ler"}>
          <IconUpload width={13} height={13} /> {busy === "ler" ? "A ler…" : "Ler página"}
        </Button>
      </div>

      {leitura && (
        <div className="rounded-xl border border-border bg-surface-2/40 p-3">
          <p className="text-[11px] font-extrabold uppercase tracking-widest text-ink-2">
            método {leitura.metodo} · {leitura.posts.length} publicações ·{" "}
            {leitura.bloqueado ? "bloqueado pela rede" : "leitura directa"}
          </p>
          <ul className="mt-1 space-y-1 text-[11px] text-ink-2">
            {leitura.avisos.map((a) => (
              <li key={a}>• {a}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid gap-2 md:grid-cols-3">
        <label className="text-[11px] font-bold text-ink-2">
          @handle
          <Input value={handle} onChange={(e) => setHandle(e.target.value)} placeholder="marca_conc" className="mt-1 h-8 text-[12px]" />
        </label>
        <label className="text-[11px] font-bold text-ink-2">
          Seguidores
          <Input
            value={followers}
            onChange={(e) => setFollowers(e.target.value)}
            placeholder="12500"
            inputMode="numeric"
            className="mt-1 h-8 text-[12px]"
          />
        </label>
        <label className="text-[11px] font-bold text-ink-2">
          Bio
          <Input value={bio} onChange={(e) => setBio(e.target.value)} placeholder="o que a marca diz de si" className="mt-1 h-8 text-[12px]" />
        </label>
      </div>

      <label className="block text-[11px] font-bold text-ink-2">
        Publicações recentes que observaste (uma por linha)
        <textarea
          value={postsTexto}
          onChange={(e) => setPostsTexto(e.target.value)}
          rows={3}
          placeholder={"Novo menu de fim de ano — 480 gostos\nPromoção 2 em 1 em Luanda"}
          className="mt-1 w-full rounded-[10px] border border-border bg-surface p-2 text-[12px]"
        />
      </label>

      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" onClick={guardar} disabled={busy === "guardar" || !url.trim()}>
          <IconCheck width={13} height={13} /> {busy === "guardar" ? "A guardar…" : "Guardar snapshot"}
        </Button>
        <span className="text-[11px] text-ink-2">
          {snapshots.length
            ? `${snapshots.length} snapshot(s) guardado(s) · último ${formatDate(snapshots[0].fetched_at)}`
            : "ainda sem snapshots"}
        </span>
      </div>

      {Object.entries(porConcorrente).length > 0 && (
        <div className="space-y-1.5 border-t border-border pt-3">
          {Object.entries(porConcorrente).map(([id, lista]) => {
            const nome = competitors.find((c) => c.id === id)?.name ?? "—";
            const s = lista[0];
            return (
              <div key={id} className="flex flex-wrap items-center gap-2 text-[11px]">
                <b className="text-ink">{nome}</b>
                <span className="text-ink-2">
                  @{s.handle ?? "—"} · {s.followers?.toLocaleString("pt-PT") ?? "—"} seguidores · {s.posts?.length ?? 0}{" "}
                  publicações · {s.metodo} · {formatDate(s.fetched_at)}
                </span>
                {s.bloqueado && <span className="rounded-full bg-[#92400E]/10 px-2 py-0.5 font-extrabold text-[#92400E]">parcial</span>}
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
