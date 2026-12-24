"use client";

import { useState, type ComponentProps } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button, Input } from "@/components/ui";
import { IconEye, IconEyeOff } from "@/components/icons";
import { cn } from "@/lib/utils";

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"
      />
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"
      />
    </svg>
  );
}

/**
 * Botão "Continuar com Google" via Supabase Auth (OAuth).
 * Volta sempre a /auth/callback (troca o código por sessão) e de lá
 * para `next` — utilizadores novos passam pelo onboarding no gate
 * da área autenticada. Se o fornecedor Google não estiver activado
 * no projecto Supabase, o erro é mostrado na página (login por email
 * continua a funcionar).
 */
export function GoogleButton({
  label = "Continuar com Google",
  next = "/dashboard",
  onError,
}: {
  label?: string;
  next?: string;
  onError?: (message: string) => void;
}) {
  const [loading, setLoading] = useState(false);

  async function signInWithGoogle() {
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
      },
    });
    if (error) {
      setLoading(false);
      onError?.("Não foi possível continuar com Google de momento. Tenta com email e palavra-passe.");
    }
    // Sem erro: o browser sai para o Google e volta via /auth/callback.
  }

  return (
    <Button
      type="button"
      variant="secondary"
      size="lg"
      className="w-full gap-2.5"
      onClick={signInWithGoogle}
      disabled={loading}
    >
      <GoogleIcon />
      {loading ? "A ligar ao Google…" : label}
    </Button>
  );
}

export function AuthDivider({ text = "ou com email" }: { text?: string }) {
  return (
    <div className="my-5 flex items-center gap-3" aria-hidden="true">
      <span className="h-px flex-1 bg-border" />
      <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-2">{text}</span>
      <span className="h-px flex-1 bg-border" />
    </div>
  );
}

/** Campo de palavra-passe com botão mostrar/ocultar (olho). */
export function PasswordInput({ className, ...props }: ComponentProps<typeof Input>) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input {...props} type={show ? "text" : "password"} className={cn("pr-11", className)} />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        aria-label={show ? "Ocultar palavra-passe" : "Mostrar palavra-passe"}
        aria-pressed={show}
        className="absolute right-1.5 top-7 grid h-8 w-9 place-items-center rounded-md text-ink-2 transition-colors hover:text-ink"
      >
        {show ? <IconEyeOff width={17} height={17} /> : <IconEye width={17} height={17} />}
      </button>
    </div>
  );
}
