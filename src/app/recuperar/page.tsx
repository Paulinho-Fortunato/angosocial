"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Button, Input } from "@/components/ui";
import { AuthLayout } from "@/components/AuthLayout";

const ERROR_CLS =
  "rounded-[10px] border border-bad/40 bg-bad/10 px-3.5 py-2.5 text-sm font-semibold text-bad";

export default function RecuperarPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const supabase = createClient();
    const { error: err } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/redefinir`,
    });
    setLoading(false);
    if (err) {
      setError("Não foi possível enviar o email. Verifica o endereço e tenta outra vez.");
      return;
    }
    setSent(true);
  }

  return (
    <AuthLayout
      panelTitle="Recupera o acesso à tua conta."
      panelText="Enviamos-te um link seguro — válido durante 1 hora — para definires uma nova palavra-passe."
    >
      {sent ? (
        <div className="card p-6 space-y-3">
          <h1 className="text-xl font-extrabold">Email enviado</h1>
          <p className="text-sm text-muted-foreground">
            Se existir uma conta para <b className="text-foreground">{email}</b>, recebes um link de
            redefinição válido durante 1 hora. Confirma também a pasta de spam.
          </p>
          <div className="flex gap-2 pt-1">
            <Link href="/login" className="inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground transition hover:opacity-90">
              Voltar à entrada
            </Link>
            <button
              onClick={() => setSent(false)}
              className="inline-flex h-10 items-center rounded-xl border border-border px-4 text-sm font-bold text-muted-foreground transition hover:text-foreground"
            >
              Usar outro email
            </button>
          </div>
        </div>
      ) : (
        <>
          <h1 className="display text-2xl font-extrabold">Recuperar palavra-passe</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Escreve o email da conta e enviamos-te um link para definires uma nova palavra-passe.
          </p>
          <form onSubmit={submit} className="mt-6 space-y-4">
            <Input
              label="Email"
              name="email"
              type="email"
              autoComplete="email"
              required
              placeholder="tu@exemplo.ao"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            {error && (
              <p role="alert" className={ERROR_CLS}>
                {error}
              </p>
            )}
            <Button type="submit" className="w-full" size="lg" disabled={loading}>
              {loading ? "A enviar…" : "Enviar link de recuperação"}
            </Button>
          </form>
          <p className="mt-6 text-sm text-muted-foreground">
            Lembraste-te?{" "}
            <Link href="/login" className="font-semibold text-primary underline-offset-2 hover:underline">
              Entrar
            </Link>
          </p>
        </>
      )}
    </AuthLayout>
  );
}
