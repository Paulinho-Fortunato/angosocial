"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/components/toast";
import {
  IconCheck,
  IconGlobe,
  IconLink,
  IconPlus,
  IconTrash,
  IconUpload,
} from "@/components/icons";
import { cn } from "@/lib/utils";

type Brand = {
  id: string;
  name: string;
  tagline: string | null;
  primary_color: string;
  secondary_color: string;
  accent_color: string;
  website: string | null;
  social: Record<string, string> | null;
  logo_url: string | null;
  sector: string | null;
  tone: string | null;
  audience: string | null;
};

type Draft = {
  id?: string;
  name: string;
  tagline: string;
  primary_color: string;
  secondary_color: string;
  accent_color: string;
  website: string;
  instagram: string;
  facebook: string;
  logo_url: string | null;
  sector: string;
  tone: string;
  audience: string;
};

const EMPTY: Draft = {
  name: "",
  tagline: "",
  primary_color: "#4F46E5",
  secondary_color: "#FF6B4A",
  accent_color: "#172033",
  website: "",
  instagram: "",
  facebook: "",
  logo_url: null,
  sector: "",
  tone: "",
  audience: "",
};

const COLOR_FIELDS = [
  { key: "primary_color", label: "Primária", hint: "Fundo e botões" },
  { key: "secondary_color", label: "Secundária", hint: "Destaques e etiquetas" },
  { key: "accent_color", label: "Destaque", hint: "Texto e contraste" },
] as const;

function toDraft(b: Brand): Draft {
  return {
    id: b.id,
    name: b.name,
    tagline: b.tagline ?? "",
    primary_color: b.primary_color,
    secondary_color: b.secondary_color,
    accent_color: b.accent_color,
    website: b.website ?? "",
    instagram: b.social?.instagram ?? "",
    facebook: b.social?.facebook ?? "",
    logo_url: b.logo_url,
    sector: b.sector ?? "",
    tone: b.tone ?? "",
    audience: b.audience ?? "",
  };
}

function readAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error("read"));
    r.readAsDataURL(file);
  });
}

/** Reduz imagens raster para 512 px de lado maior — mantém a base leve. */
function downscale(file: File, max = 512): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d");
      URL.revokeObjectURL(url);
      if (!ctx) return reject(new Error("ctx"));
      ctx.drawImage(img, 0, 0, w, h);
      resolve(c.toDataURL("image/png"));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("img"));
    };
    img.src = url;
  });
}

export function BrandClient({
  brands,
  stats,
}: {
  brands: Brand[];
  stats: Record<string, { total: number; publicadas: number; rascunhos: number }>;
}) {
  const router = useRouter();
  const supabase = createClient();
  const toast = useToast();
  const logoRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((d) => (d ? { ...d, [key]: value } : d));

  async function pickLogo(file: File | undefined) {
    if (!file) return;
    const isSvg = file.type === "image/svg+xml" || /\.svg$/i.test(file.name);
    const supported =
      isSvg || /^image\/(png|jpe?g|webp)$/.test(file.type) || /\.(png|jpe?g|webp)$/i.test(file.name);
    if (!supported) {
      toast.push("Formato não suportado. Usa SVG, PNG, JPG ou WEBP.", "error");
      return;
    }
    if (file.size > 2_500_000) {
      toast.push("Ficheiro grande demais (máximo 2,5 MB).", "error");
      return;
    }
    try {
      const dataUrl = isSvg ? await readAsDataURL(file) : await downscale(file);
      set("logo_url", dataUrl);
      toast.push(isSvg ? "Logótipo SVG carregado" : "Logótipo carregado");
    } catch {
      toast.push("Não foi possível ler o ficheiro.", "error");
    }
  }

  async function save() {
    if (!draft) return;
    const name = draft.name.trim();
    if (!name) {
      toast.push("Dá um nome à marca.", "error");
      return;
    }
    setSaving(true);
    const payload = {
      name,
      tagline: draft.tagline.trim() || null,
      primary_color: draft.primary_color,
      secondary_color: draft.secondary_color,
      accent_color: draft.accent_color,
      website: draft.website.trim() || null,
      social: { instagram: draft.instagram.trim(), facebook: draft.facebook.trim() },
      logo_url: draft.logo_url,
      sector: draft.sector.trim() || null,
      tone: draft.tone.trim() || null,
      audience: draft.audience.trim() || null,
    };
    const { error } = draft.id
      ? await supabase.from("brands").update(payload).eq("id", draft.id)
      : await supabase.from("brands").insert(payload);
    setSaving(false);
    if (error) {
      toast.push("Não foi possível guardar a marca. Tenta outra vez.", "error");
      return;
    }
    toast.push(draft.id ? "Marca guardada" : "Marca criada");
    setDraft(null);
    router.refresh();
  }

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.push(`${text} copiado`);
    } catch {
      toast.push("Não foi possível copiar", "error");
    }
  };

  return (
    <>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {brands.map((b) => {
          const s = stats[b.id] ?? { total: 0, publicadas: 0, rascunhos: 0 };
          return (
            <button
              key={b.id}
              onClick={() => setDraft(toDraft(b))}
              className="card group space-y-4 p-0 text-left transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]"
            >
              <div
                className="flex items-start justify-between rounded-t-[var(--radius-card)] p-5 pb-4"
                style={{ background: `linear-gradient(135deg, ${b.primary_color}22, transparent 70%)` }}
              >
                <div className="flex items-center gap-3">
                  {b.logo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={b.logo_url}
                      alt={`Logótipo de ${b.name}`}
                      className="h-12 w-12 rounded-xl bg-white object-contain p-1.5 shadow-sm ring-1 ring-black/5"
                    />
                  ) : (
                    <div
                      className="grid h-12 w-12 place-items-center rounded-xl text-lg font-extrabold text-white shadow-sm"
                      style={{ backgroundColor: b.primary_color }}
                    >
                      {b.name.charAt(0)}
                    </div>
                  )}
                  <div>
                    <p className="font-extrabold leading-tight">{b.name}</p>
                    {b.tagline && <p className="text-xs text-muted-foreground">{b.tagline}</p>}
                    {b.sector && (
                      <p className="text-[10px] font-bold uppercase tracking-wider text-primary">{b.sector}</p>
                    )}
                  </div>
                </div>
                <span className="flex gap-1.5">
                  {[b.primary_color, b.secondary_color, b.accent_color].map((c, i) => (
                    <span
                      key={i}
                      className="h-4 w-4 rounded-full border border-black/10"
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-px border-y border-border bg-border">
                {[
                  { n: s.total, l: "publicações" },
                  { n: s.publicadas, l: "publicadas" },
                  { n: s.rascunhos, l: "rascunhos" },
                ].map((x) => (
                  <div key={x.l} className="bg-card px-2 py-3 text-center">
                    <div className="tnum text-xl font-extrabold">{x.n}</div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      {x.l}
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-2 px-5 pb-5">
                <div className="flex flex-wrap items-center gap-1.5">
                  {[b.primary_color, b.secondary_color, b.accent_color].map((c) => (
                    <span
                      key={c}
                      className="tnum rounded-md bg-[var(--surface-2)] px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground"
                    >
                      {c}
                    </span>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                  {b.website && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-2)] px-2.5 py-1 font-semibold">
                      <IconGlobe size={12} /> {b.website.replace(/^https?:\/\//, "")}
                    </span>
                  )}
                  {b.social?.instagram && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-2)] px-2.5 py-1 font-semibold">
                      <IconLink size={12} /> {b.social.instagram}
                    </span>
                  )}
                  {b.social?.facebook && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-2)] px-2.5 py-1 font-semibold">
                      <IconLink size={12} /> {b.social.facebook}
                    </span>
                  )}
                  <span className="ml-auto font-bold text-primary opacity-0 transition group-hover:opacity-100">
                    Editar →
                  </span>
                </div>
              </div>
            </button>
          );
        })}

        <button
          onClick={() => setDraft({ ...EMPTY })}
          className="grid min-h-56 place-items-center rounded-[var(--radius-card)] border-2 border-dashed border-border p-6 text-center transition hover:border-primary hover:bg-primary/5"
        >
          <div className="space-y-2 text-muted-foreground">
            <span className="mx-auto grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary">
              <IconPlus size={20} />
            </span>
            <p className="text-sm font-extrabold text-foreground">Nova marca</p>
            <p className="text-xs">Cores, contactos e kit para os templates.</p>
          </div>
        </button>
      </div>

      {draft && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/45 p-3 sm:p-4"
          onClick={() => setDraft(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={draft.id ? `Editar ${draft.name}` : "Nova marca"}
            className="card max-h-[92vh] w-full max-w-3xl overflow-y-auto p-0"
          >
            <div className="flex items-start justify-between gap-3 border-b border-border p-5">
              <div>
                <h2 className="text-lg font-extrabold">
                  {draft.id ? `Editar ${draft.name}` : "Nova marca"}
                </h2>
                <p className="text-xs text-muted-foreground">
                  Estas cores ficam disponíveis em todos os templates.
                </p>
              </div>
              <button
                onClick={() => setDraft(null)}
                className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground transition hover:bg-[var(--surface-2)] hover:text-foreground"
                aria-label="Fechar"
              >
                ✕
              </button>
            </div>

            <div className="grid gap-0 md:grid-cols-[1.15fr_1fr]">
              {/* formulário */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  save();
                }}
                className="space-y-4 p-5"
              >
                <Field label="Nome da marca">
                  <input
                    value={draft.name}
                    onChange={(e) => set("name", e.target.value)}
                    required
                    className="input"
                    placeholder="Ex.: Café Central"
                  />
                </Field>
                <Field label="Slogan (opcional)">
                  <input
                    value={draft.tagline}
                    onChange={(e) => set("tagline", e.target.value)}
                    className="input"
                    placeholder="Ex.: Torrado em Luanda desde 1998"
                  />
                </Field>

                <div className="rounded-xl border border-dashed border-primary/40 bg-primary-soft/40 p-3">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-primary">
                    Brand Kit inteligente
                  </p>
                  <p className="mb-2.5 text-[11px] leading-relaxed text-muted-foreground">
                    Estes três campos alimentam a AngoSocial AI: sector, tom de voz e público. Sem eles, a IA responde de
                    forma genérica.
                  </p>
                  <div className="grid gap-2.5 sm:grid-cols-3">
                    <Field label="Sector">
                      <input
                        value={draft.sector}
                        onChange={(e) => set("sector", e.target.value)}
                        className="input"
                        placeholder="Restauração"
                      />
                    </Field>
                    <Field label="Tom de voz">
                      <input
                        value={draft.tone}
                        onChange={(e) => set("tone", e.target.value)}
                        className="input"
                        placeholder="Próximo"
                      />
                    </Field>
                    <Field label="Público">
                      <input
                        value={draft.audience}
                        onChange={(e) => set("audience", e.target.value)}
                        className="input"
                        placeholder="Jovens em Luanda"
                      />
                    </Field>
                  </div>
                </div>

                <Field label="Logótipo" hint="SVG (preferido), PNG, JPG ou WEBP · até 2,5 MB">
                  <div className="flex items-center gap-3">
                    <span className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-xl border border-border bg-[var(--surface-2)]">
                      {draft.logo_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={draft.logo_url}
                          alt="Pré-visualização do logótipo"
                          className="h-full w-full object-contain p-1"
                        />
                      ) : (
                        <IconUpload size={18} className="text-muted-foreground" />
                      )}
                    </span>
                    <div className="flex flex-1 flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => logoRef.current?.click()}
                        className="h-9 rounded-xl border border-border px-3 text-xs font-bold transition hover:border-primary hover:text-primary"
                      >
                        {draft.logo_url ? "Substituir logótipo" : "Carregar logótipo"}
                      </button>
                      {draft.logo_url && (
                        <button
                          type="button"
                          onClick={() => set("logo_url", null)}
                          className="inline-flex h-9 items-center gap-1 rounded-xl border border-border px-3 text-xs font-bold text-muted-foreground transition hover:text-foreground"
                        >
                          <IconTrash size={13} /> Remover
                        </button>
                      )}
                    </div>
                    <input
                      ref={logoRef}
                      type="file"
                      accept="image/svg+xml,image/png,image/jpeg,image/webp"
                      hidden
                      onChange={(e) => pickLogo(e.target.files?.[0])}
                    />
                  </div>
                </Field>

                <div className="space-y-2">
                  {COLOR_FIELDS.map((f) => (
                    <div key={f.key} className="flex items-center gap-3">
                      <label
                        className="relative h-10 w-10 shrink-0 cursor-pointer overflow-hidden rounded-lg ring-1 ring-black/10"
                        style={{ backgroundColor: draft[f.key] }}
                      >
                        <input
                          type="color"
                          value={draft[f.key]}
                          onChange={(e) => set(f.key, e.target.value)}
                          aria-label={`Cor ${f.label}`}
                          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                        />
                      </label>
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground">
                          {f.label}
                        </p>
                        <p className="text-[11px] text-muted-foreground">{f.hint}</p>
                      </div>
                      <input
                        value={draft[f.key]}
                        onChange={(e) => set(f.key, e.target.value)}
                        aria-label={`Código ${f.label}`}
                        className="tnum h-9 w-[92px] rounded-lg border border-border bg-[var(--surface-2)] px-2 text-xs font-bold uppercase outline-none focus:border-primary"
                      />
                    </div>
                  ))}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Website">
                    <input
                      value={draft.website}
                      onChange={(e) => set("website", e.target.value)}
                      className="input"
                      placeholder="https://…"
                    />
                  </Field>
                  <Field label="Instagram">
                    <input
                      value={draft.instagram}
                      onChange={(e) => set("instagram", e.target.value)}
                      className="input"
                      placeholder="@perfil"
                    />
                  </Field>
                  <Field label="Facebook">
                    <input
                      value={draft.facebook}
                      onChange={(e) => set("facebook", e.target.value)}
                      className="input"
                      placeholder="Página"
                    />
                  </Field>

                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setDraft(null)}
                    className="h-10 rounded-xl border border-border px-4 text-sm font-bold text-muted-foreground transition hover:text-foreground"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground transition hover:opacity-90 disabled:opacity-60"
                  >
                    {saving ? "A guardar…" : <><IconCheck size={15} /> Guardar marca</>}
                  </button>
                </div>
              </form>

              {/* kit ao vivo */}
              <div className="border-t border-border bg-[var(--surface-2)]/60 p-5 md:border-l md:border-t-0">
                <p className="mb-3 text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground">
                  Kit ao vivo
                </p>
                <div
                  className="overflow-hidden rounded-2xl p-5 shadow-[var(--shadow-card)] ring-1 ring-black/5"
                  style={{ backgroundColor: draft.primary_color }}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="grid h-9 w-9 place-items-center overflow-hidden rounded-lg bg-white/15 backdrop-blur">
                      {draft.logo_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={draft.logo_url} alt="" className="h-full w-full object-contain p-1" />
                      ) : (
                        <span
                          className="text-sm font-extrabold"
                          style={{ color: "#fff" }}
                        >
                          {(draft.name || "M").charAt(0).toUpperCase()}
                        </span>
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-extrabold" style={{ color: "#fff" }}>
                        {draft.name || "A tua marca"}
                      </p>
                      <p className="truncate text-[11px]" style={{ color: "#ffffffb0" }}>
                        {draft.tagline || "Slogan da marca"}
                      </p>
                    </div>
                  </div>

                  <p
                    className="mt-4 text-xl font-extrabold leading-tight"
                    style={{ color: draft.accent_color }}
                  >
                    Publica com a tua identidade
                  </p>
                  <p className="mt-1 text-[11px]" style={{ color: "#ffffffb0" }}>
                    Os templates assumem estas cores automaticamente.
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <span
                      className="rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider"
                      style={{ backgroundColor: draft.secondary_color, color: "#fff" }}
                    >
                      Destaque
                    </span>
                    <span className="rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-bold text-white">
                      {draft.instagram || "@instagram"}
                    </span>
                  </div>
                </div>

                <div className="mt-4 space-y-1.5">
                  {COLOR_FIELDS.map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      onClick={() => copy(draft[f.key])}
                      className="flex w-full items-center gap-2 rounded-lg bg-card px-2.5 py-1.5 text-left text-[11px] transition hover:ring-1 hover:ring-primary/30"
                    >
                      <span
                        className="h-4 w-4 rounded ring-1 ring-black/10"
                        style={{ backgroundColor: draft[f.key] }}
                      />
                      <span className="font-bold">{f.label}</span>
                      <span className="tnum ml-auto font-bold uppercase text-muted-foreground">
                        {draft[f.key]}
                      </span>
                    </button>
                  ))}
                </div>
                <p className="mt-3 text-[11px] text-muted-foreground">
                  Clica numa cor para copiar o código.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className={cn("text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground")}>
        {label}
      </span>
      {children}
      {hint && <span className="block text-[11px] text-muted-foreground">{hint}</span>}
    </label>
  );
}
