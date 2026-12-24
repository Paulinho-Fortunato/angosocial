"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button, Input } from "@/components/ui";
import { useToast } from "@/components/toast";
import { IconCheck } from "@/components/icons";
import { cn } from "@/lib/utils";

const NEGOCIOS = [
  "Loja ou comércio",
  "Restaurante ou café",
  "Salão ou beleza",
  "Serviços profissionais",
  "Criador de conteúdo",
  "Agência de marketing",
  "Marca pessoal",
  "Outro",
];

const REDES = ["Instagram", "Facebook", "TikTok", "LinkedIn", "WhatsApp", "YouTube"];

const OBJETIVOS = [
  "Vender mais",
  "Fidelizar clientes",
  "Anunciar promoções",
  "Criar uma marca",
  "Crescer seguidores",
];

const CORES = ["#4F46E5", "#FF6B4A", "#10B981", "#D97706", "#DB2777", "#1D3557"];

function Chip({
  active,
  children,
  onClick,
  multi,
}: {
  active: boolean;
  children: React.ReactNode;
  onClick: () => void;
  multi?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "px-4 py-2.5 rounded-[10px] border text-sm font-semibold text-left transition-all",
        active
          ? "border-primary bg-primary-soft text-primary ring-2 ring-primary/20"
          : "border-border bg-surface text-ink hover:border-ink-2/50"
      )}
    >
      <span className="flex items-center gap-2">
        {multi && (
          <span
            className={cn(
              "w-4 h-4 rounded border grid place-items-center",
              active ? "bg-primary border-primary text-white" : "border-border"
            )}
          >
            {active && <IconCheck width={11} height={11} />}
          </span>
        )}
        {children}
      </span>
    </button>
  );
}

export default function OnboardingPage() {
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [negocio, setNegocio] = useState("");
  const [redes, setRedes] = useState<string[]>(["Instagram", "Facebook"]);
  const [objetivo, setObjetivo] = useState("");
  const [marca, setMarca] = useState("");
  const [cor, setCor] = useState(CORES[0]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggleRede(r: string) {
    setRedes((v) => (v.includes(r) ? v.filter((x) => x !== r) : [...v, r]));
  }

  async function finish() {
    setSaving(true);
    setError(null);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setSaving(false);
      setError("Sessão expirada. Entra outra vez.");
      return;
    }

    // UPSERT (não UPDATE): quem entrou com Google pode não ter linha em
    // `profiles`; um UPDATE afectaria 0 linhas sem erro e o gate voltava a
    // mandar para o onboarding em cada login. Guardar também a área e o
    // objectivo (templates passam a ser ordenados por relevância para o
    // sector). As colunas novas podem ainda não existir em produção —
    // se o upsert completo falhar, repetir só com onboarding_done.
    const sectorFields = {
      business_sector: negocio || null,
      objective: objetivo || null,
      social_networks: redes,
    };
    let { error: upErr } = await supabase
      .from("profiles")
      .upsert({ id: user.id, onboarding_done: true, ...sectorFields }, { onConflict: "id" });
    if (upErr) {
      ({ error: upErr } = await supabase
        .from("profiles")
        .upsert({ id: user.id, onboarding_done: true }, { onConflict: "id" }));
    }
    if (upErr) {
      setSaving(false);
      setError("Não foi possível guardar as definições.");
      return;
    }
    // Confirmar que ficou mesmo guardado antes de sair daqui.
    const { data: saved, error: checkErr } = await supabase
      .from("profiles")
      .select("onboarding_done")
      .eq("id", user.id)
      .single();
    if (checkErr || !saved?.onboarding_done) {
      setSaving(false);
      setError("Não foi possível confirmar o registo. Tenta outra vez.");
      return;
    }

    if (marca.trim()) {
      const { error: brandErr } = await supabase.from("brands").insert({
        owner_id: user.id,
        name: marca.trim(),
        sector: negocio || null,
        primary_color: cor,
        secondary_color: "#FF6B4A",
        accent_color: "#172033",
        social: Object.fromEntries(redes.map((r) => [r.toLowerCase(), ""])),
      });
      if (brandErr) {
        toast.push("A marca não foi criada — podes adicioná-la depois em Marcas.", "error");
      }
    }

    // Navegação completa: evita cache do router com o layout antigo
    // (onboarding_done=false) a devolver o utilizador ao assistente.
    window.location.assign("/dashboard");
  }

  return (
    <div className="min-h-[calc(100dvh-4rem)] flex items-center justify-center px-5 py-10">
      <div className="w-full max-w-xl">
        <div className="flex items-center gap-3 mb-8">
          {[1, 2].map((s) => (
            <div key={s} className="flex-1">
              <div
                className={cn(
                  "h-1.5 rounded-full transition-colors",
                  step >= s ? "bg-primary" : "bg-border"
                )}
              />
              <p className={cn("text-[11px] font-bold mt-2", step >= s ? "text-primary" : "text-ink-2")}>
                {s === 1 ? "Sobre ti" : "A tua marca"}
              </p>
            </div>
          ))}
        </div>

        {step === 1 && (
          <div className="space-y-7">
            <div>
              <h1 className="display text-2xl font-extrabold">
                Qual é o teu tipo de negócio?
              </h1>
              <div className="grid sm:grid-cols-2 gap-2.5 mt-4">
                {NEGOCIOS.map((n) => (
                  <Chip key={n} active={negocio === n} onClick={() => setNegocio(n)}>
                    {n}
                  </Chip>
                ))}
              </div>
            </div>

            <div>
              <h2 className="display text-xl font-extrabold">Que redes usas?</h2>
              <div className="flex flex-wrap gap-2.5 mt-4">
                {REDES.map((r) => (
                  <Chip key={r} multi active={redes.includes(r)} onClick={() => toggleRede(r)}>
                    {r}
                  </Chip>
                ))}
              </div>
            </div>

            <div>
              <h2 className="display text-xl font-extrabold">Qual o teu objetivo?</h2>
              <div className="flex flex-wrap gap-2.5 mt-4">
                {OBJETIVOS.map((o) => (
                  <Chip key={o} active={objetivo === o.trim()} onClick={() => setObjetivo(o.trim())}>
                    {o.trim()}
                  </Chip>
                ))}
              </div>
            </div>

            {error && <p className="text-sm text-bad font-semibold">{error}</p>}

            <Button
              size="lg"
              className="w-full"
              disabled={!negocio || !objetivo || redes.length === 0}
              onClick={() => setStep(2)}
            >
              Continuar
            </Button>
            {(!negocio || !objetivo || redes.length === 0) && (
              <p className="text-center text-xs text-ink-2">
                Escolhe o tipo de negócio, pelo menos uma rede e o teu objectivo.
              </p>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <div>
              <h1 className="display text-2xl font-extrabold">
                Vamos criar a tua marca
              </h1>
              <p className="text-sm text-ink-2 mt-2">
                O Brand Kit guarda cores, logótipo e regras — aplicas a qualquer
                design num clique. Podes saltar e fazer depois.
              </p>
            </div>

            <Input
              label="Nome da marca"
              name="marca"
              placeholder="Ex.: Café Central"
              value={marca}
              onChange={(e) => setMarca(e.target.value)}
            />

            <div>
              <p className="text-[13px] font-semibold mb-2">Cor principal</p>
              <div className="flex gap-2.5 flex-wrap">
                {CORES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCor(c)}
                    aria-label={`Cor ${c}`}
                    aria-pressed={cor === c}
                    className={cn(
                      "w-10 h-10 rounded-xl border-2 transition-transform",
                      cor === c ? "border-ink scale-110" : "border-transparent"
                    )}
                    style={{ background: c }}
                  />
                ))}
              </div>
            </div>

            {error && <p className="text-sm text-bad font-semibold">{error}</p>}

            <div className="flex gap-3">
              <Button variant="secondary" size="lg" onClick={() => setStep(1)}>
                Voltar
              </Button>
              <Button size="lg" className="flex-1" onClick={finish} disabled={saving}>
                {saving ? "A guardar…" : "Entrar na AngoSocial"}
              </Button>
            </div>
            <button
              type="button"
              onClick={finish}
              className="w-full text-sm text-ink-2 hover:text-ink font-semibold"
            >
              Saltar por agora
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

