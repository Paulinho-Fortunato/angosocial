"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button, Input } from "@/components/ui";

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
    <div className="min-h-dvh grid place-items-center px-5 py-12">
      <div className="w-full max-w-sm">
        <Link href="/" className="flex items-center gap-2.5 font-extrabold text-lg mb-8">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.svg" alt="" className="w-9 h-9" />
          AngoSocial
        </Link>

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
              <Input
                label="Nova palavra-passe"
                name="password"
                type="password"
                autoComplete="new-password"
                required
                hint="Mínimo de 6 caracteres."
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <Input
                label="Repetir palavra-passe"
                name="confirm"
                type="password"
                autoComplete="new-password"
                required
                placeholder="••••••••"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
              {error && (
                <p role="alert" className="text-sm font-semibold text-bad">
                  {error}
                </p>
              )}
              <Button type="submit" className="w-full" size="lg" disabled={loading}>
                {loading ? "A guardar…" : "Guardar nova palavra-passe"}
              </Button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
