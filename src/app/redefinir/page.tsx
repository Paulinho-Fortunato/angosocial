"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui";
import { AuthLayout } from "@/components/AuthLayout";
import { PasswordInput } from "@/components/AuthExtras";

const ERROR_CLS =
  "rounded-[10px] border border-bad/40 bg-bad/10 px-3.5 py-2.5 text-sm font-semibold text-bad";

export default function RedefinirPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [hasSession, setHasSession] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getSession().then(({ data }) => {
      setHasSession(!!data.session);
      setChecking(false);
    });
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 6) {
      setError("A palavra-passe precisa de pelo menos 6 caracteres.");
      return;
    }
    if (password !== confirm) {
      setError("As palavras-passe não coincidem.");
      return;
    }
    setLoading(true);
    const supabase = createClient();
    const { error: err } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (err) {
      setError("Não foi possível alterar a palavra-passe. O link pode ter expirado — pede um novo.");
      return;
    }
    setDone(true);
    setTimeout(() => {
      router.push("/dashboard");
      router.refresh();
    }, 1600);
  }

  return (
    <AuthLayout
      panelTitle="Define a tua nova palavra-passe."
      panelText="Escolhe uma palavra-passe de pelo menos 6 caracteres. Depois voltas directamente à tua conta."
    >
      {checking ? (
        <p className="text-sm text-muted-foreground">A verificar o link…</p>
      ) : !hasSession ? (
        <div className="card p-6 space-y-3">
          <h1 className="text-xl font-extrabold">Link inválido ou expirado</h1>
          <p className="text-sm text-muted-foreground">
            Este link de redefinição já não é válido. Pede um novo na página de recuperação — o link
            é válido durante 1 hora.
          </p>
          <Link
            href="/recuperar"
            className="inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground transition hover:opacity-90"
          >
            Pedir novo link
          </Link>
        </div>
      ) : done ? (
        <div className="card p-6 space-y-2">
          <h1 className="text-xl font-extrabold text-ok">Palavra-passe alterada</h1>
          <p className="text-sm text-muted-foreground">A entrar na tua conta…</p>
        </div>
      ) : (
        <>
          <h1 className="display text-2xl font-extrabold">Nova palavra-passe</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Escolhe uma palavra-passe de pelo menos 6 caracteres.
          </p>
          <form onSubmit={submit} className="mt-6 space-y-4">
            <PasswordInput
              label="Nova palavra-passe"
              name="password"
              autoComplete="new-password"
              required
              hint="Mínimo de 6 caracteres."
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <PasswordInput
              label="Repetir palavra-passe"
              name="confirm"
              autoComplete="new-password"
              required
              placeholder="••••••••"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
            {error && (
              <p role="alert" className={ERROR_CLS}>
                {error}
              </p>
            )}
            <Button type="submit" className="w-full" size="lg" disabled={loading}>
              {loading ? "A guardar…" : "Guardar nova palavra-passe"}
            </Button>
          </form>
        </>
      )}
    </AuthLayout>
  );
}
