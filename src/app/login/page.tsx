"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button, Input } from "@/components/ui";

function LoginForm() {
  const params = useSearchParams();
  const requestedNext = params.get("next");
  const next = requestedNext?.startsWith("/") && !requestedNext.startsWith("//")
    ? requestedNext
    : "/dashboard";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) {
      setError("Email ou palavra-passe incorretos. Tenta outra vez.");
      return;
    }
    // Após signInWithPassword, o cookie de sessão pode ainda não estar visível
    // para a navegação RSC já em curso. Uma navegação completa força o servidor
    // e o proxy a lerem a sessão recém-criada, evitando o dashboard vazio até refresh.
    window.location.assign(next);
  }

  return (
    <div className="min-h-dvh grid lg:grid-cols-2">
      <div className="flex flex-col justify-center px-6 sm:px-12 lg:px-16 py-12">
        <Link href="/" className="flex items-center gap-2.5 font-extrabold text-lg mb-10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.svg" alt="" className="w-9 h-9" />
          AngoSocial
        </Link>
        <h1 className="display text-3xl font-extrabold">Entrar na tua conta</h1>
        <p className="mt-2 text-sm text-ink-2">
          Bem-vindo de volta. Continua de onde paraste.
        </p>

        <form onSubmit={submit} className="mt-8 space-y-4 max-w-sm w-full">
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
          <Input
            label="Palavra-passe"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {error && (
            <p role="alert" className="text-sm text-bad font-semibold">
              {error}
            </p>
          )}
          <Button type="submit" className="w-full" size="lg" disabled={loading}>
            {loading ? "A entrar…" : "Entrar"}
          </Button>
        </form>

        <p className="mt-3 max-w-sm w-full text-right text-sm">
          <Link href="/recuperar" className="font-semibold text-primary hover:underline">
            Esqueceste-te da palavra-passe?
          </Link>
        </p>

        <p className="mt-8 text-sm text-ink-2">
          Ainda não tens conta?{" "}
          <Link href="/registo" className="text-primary font-semibold hover:underline">
            Criar gratuitamente
          </Link>
        </p>
      </div>

      <div className="hidden lg:block ruled border-l border-border bg-surface/60 relative">
        <div className="absolute inset-0 flex items-center justify-center p-16">
          <div className="card p-8 w-full max-w-md">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-ink-2">
              A tua área de trabalho
            </p>
            <h2 className="display mt-4 text-2xl font-extrabold leading-tight">
              Os teus projectos, marcas e conteúdos num só lugar.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-2">
              Inicia sessão para continuares a trabalhar. Só mostramos aqui os dados associados à tua conta.
            </p>
            <div className="mt-6 border-t border-border pt-4 text-sm text-ink-2">
              Precisas de ajuda para aceder? Usa a opção «Esqueceste-te da palavra-passe?».
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
