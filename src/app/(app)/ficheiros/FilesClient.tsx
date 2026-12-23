"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/components/toast";
import { downloadBlob } from "@/lib/export-image";
import { formatBytes, cn } from "@/lib/utils";
import { IconUpload, IconTrash, IconDownload, IconFolder, IconGrid, IconList, IconSearch, IconImage, IconFile, IconVideo, IconType } from "@/components/icons";

type FileRow = {
  id: string;
  name: string;
  mime: string | null;
  size: number | null;
  kind: string | null;
  folder: string | null;
  project_id: string | null;
  storage_path: string | null;
  created_at: string;
  project_name: string | null;
};

function uploadPath(userId: string, fileName: string) {
  return `${userId}/${Date.now()}-${fileName}`;
}

const KIND_ICONS: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
  imagem: IconImage,
  logo: IconImage,
  video: IconVideo,
  export: IconFile,
  fonte: IconType,
};

export function FilesClient({ files, projects }: { files: FileRow[]; projects: { id: string; name: string }[] }) {
  const router = useRouter();
  const supabase = createClient();
  const toast = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [folder, setFolder] = useState("");
  const [q, setQ] = useState("");
  const [view, setView] = useState<"grelha" | "lista">("grelha");
  const [dragOver, setDragOver] = useState(false);

  const folders = useMemo(() => [...new Set(files.map((f) => f.folder).filter(Boolean))] as string[], [files]);
  const filtered = files.filter(
    (f) =>
      (!folder || f.folder === folder) &&
      (!q || f.name.toLowerCase().includes(q.toLowerCase())),
  );

  const download = async (f: FileRow) => {
    if (!f.storage_path) {
      toast.push("Este registo não tem ficheiro na nuvem — envia uma cópia nova.", "error");
      return;
    }
    const { data, error } = await supabase.storage.from("ficheiros").download(f.storage_path);
    if (error || !data) {
      toast.push("Não foi possível descarregar este ficheiro.", "error");
      return;
    }
    downloadBlob(data, f.name);
  };

  const upload = async (list: FileList | File[]) => {
    const arr = Array.from(list);
    if (!arr.length) return;
    setUploading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setUploading(false);
      toast.push("Sessão expirada. Entra outra vez.", "error");
      return;
    }
    let fails = 0;
    let ok = 0;
    for (const file of arr) {
      const path = uploadPath(user.id, file.name);
      const { error } = await supabase.storage.from("ficheiros").upload(path, file);
      if (error) {
        fails++;
        continue;
      }
      const kind = file.type.startsWith("image/")
        ? "imagem"
        : file.type.startsWith("video/")
          ? "video"
          : file.type.includes("pdf")
            ? "export"
            : "ficheiro";
      const { error: dbErr } = await supabase.from("files").insert({
        owner_id: user.id,
        name: file.name,
        mime: file.type || null,
        size: file.size,
        kind,
        folder: folder || "Geral",
        storage_path: path,
      });
      if (dbErr) fails++;
      else ok++;
    }
    setUploading(false);
    if (fails > 0) {
      toast.push(`${ok} enviados · ${fails} falharam — tenta outra vez.`, "error");
    } else if (ok > 0) {
      toast.push(`${ok} ficheiro(s) enviado(s) para a biblioteca`);
    }
    router.refresh();
    if (inputRef.current) inputRef.current.value = "";
  };

  const remove = async (f: FileRow) => {
    if (!confirm(`Eliminar "${f.name}"?`)) return;
    await supabase.from("files").delete().eq("id", f.id);
    router.refresh();
  };

  return (
    <>
      {/* toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <IconSearch size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Pesquisar ficheiro…"
            className="h-10 w-56 rounded-xl border border-border bg-card pl-9 pr-3 text-sm outline-none focus:border-primary"
          />
        </div>
        <select
          value={folder}
          onChange={(e) => setFolder(e.target.value)}
          className="h-10 rounded-xl border border-border bg-card px-3 text-sm outline-none focus:border-primary"
        >
          <option value="">Todas as pastas</option>
          {folders.map((f) => (
            <option key={f} value={f}>{f}</option>
          ))}
        </select>

        <div className="ml-auto flex items-center gap-2">
          <div className="flex items-center gap-1 rounded-xl border border-border bg-card p-1">
            <button onClick={() => setView("grelha")} aria-label="Grelha" className={cn("grid h-8 w-8 place-items-center rounded-lg", view === "grelha" ? "bg-primary text-primary-foreground" : "text-muted-foreground")}>
              <IconGrid size={16} />
            </button>
            <button onClick={() => setView("lista")} aria-label="Lista" className={cn("grid h-8 w-8 place-items-center rounded-lg", view === "lista" ? "bg-primary text-primary-foreground" : "text-muted-foreground")}>
              <IconList size={16} />
            </button>
          </div>
          <button
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground transition hover:opacity-90 disabled:opacity-60"
          >
            <IconUpload size={16} />
            {uploading ? "A enviar…" : "Enviar ficheiros"}
          </button>
          <input
            ref={inputRef}
            type="file"
            multiple
            className="hidden"
            onChange={(e) => e.target.files && upload(e.target.files)}
          />
        </div>
      </div>

      {/* dropzone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => { e.preventDefault(); setDragOver(false); upload(e.dataTransfer.files); }}
        className={cn(
          "grid place-items-center rounded-[var(--radius-card)] border-2 border-dashed p-6 text-center text-sm transition",
          dragOver ? "border-primary bg-primary/10" : "border-border text-muted-foreground",
        )}
      >
        {uploading ? (
          <span className="font-bold text-primary">A enviar para a biblioteca…</span>
        ) : (
          <span>
            Arrasta ficheiros para aqui ou{" "}
            <button onClick={() => inputRef.current?.click()} className="font-bold text-primary underline-offset-2 hover:underline">
              escolhe do computador
            </button>{" "}
            — imagens, vídeos, PDF e fontes até 50 MB.
          </span>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="card p-8 text-center text-sm text-muted-foreground">
          Sem ficheiros{folder ? ` na pasta ${folder}` : ""}. Envia os teus assets para os usar nos templates.
        </div>
      ) : view === "grelha" ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4 xl:grid-cols-5">
          {filtered.map((f) => {
            const Icon = KIND_ICONS[f.kind ?? ""] ?? IconFile;
            return (
              <div key={f.id} className="card group relative overflow-hidden p-0">
                <div className="grid aspect-square place-items-center bg-[var(--surface-2)] text-muted-foreground">
                  <Icon size={36} />
                </div>
                <div className="space-y-0.5 p-3">
                  <p className="truncate text-xs font-bold" title={f.name}>{f.name}</p>
                  <p className="tnum text-[11px] text-muted-foreground">
                    {f.size ? formatBytes(f.size) : "—"} · {f.folder ?? "Geral"}
                  </p>
                </div>
                <span className="absolute right-1.5 top-1.5 flex gap-1.5 opacity-0 transition group-hover:opacity-100">
                  <button
                    onClick={() => download(f)}
                    aria-label={`Descarregar ${f.name}`}
                    className="grid h-7 w-7 place-items-center rounded-lg bg-black/50 text-white transition hover:bg-primary"
                  >
                    <IconDownload size={14} />
                  </button>
                  <button
                    onClick={() => remove(f)}
                    aria-label={`Eliminar ${f.name}`}
                    className="grid h-7 w-7 place-items-center rounded-lg bg-black/50 text-white transition hover:bg-bad"
                  >
                    <IconTrash size={14} />
                  </button>
                </span>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="overflow-hidden rounded-[var(--radius-card)] border border-border bg-card">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs font-bold uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-3">Nome</th>
                <th className="px-4 py-3">Pasta</th>
                <th className="px-4 py-3">Projeto</th>
                <th className="px-4 py-3 text-right">Tamanho</th>
                <th className="px-4 py-3 text-right">Enviado</th>
                <th className="w-10 px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((f) => (
                <tr key={f.id} className="border-b border-border/60 last:border-0 hover:bg-[var(--surface-2)]">
                  <td className="px-4 py-3 font-semibold">{f.name}</td>
                  <td className="px-4 py-3 text-muted-foreground">{f.folder ?? "Geral"}</td>
                  <td className="px-4 py-3 text-muted-foreground">{f.project_name ?? "—"}</td>
                  <td className="tnum px-4 py-3 text-right text-muted-foreground">{f.size ? formatBytes(f.size) : "—"}</td>
                  <td className="px-4 py-3 text-right text-muted-foreground">
                    {new Date(f.created_at).toLocaleDateString("pt-PT")}
                  </td>
                  <td className="px-2 py-3">
                    <div className="flex justify-end gap-1">
                      <button
                        onClick={() => download(f)}
                        aria-label={`Descarregar ${f.name}`}
                        className="grid h-7 w-7 place-items-center rounded-lg text-muted-foreground transition hover:bg-primary hover:text-white"
                      >
                        <IconDownload size={14} />
                      </button>
                      <button onClick={() => remove(f)} aria-label={`Eliminar ${f.name}`} className="grid h-7 w-7 place-items-center rounded-lg text-muted-foreground transition hover:bg-bad hover:text-white">
                        <IconTrash size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
