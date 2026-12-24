"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button, Input } from "@/components/ui";
import { AuthLayout } from "@/components/AuthLayout";
import { AuthDivider, GoogleButton, PasswordInput } from "@/components/AuthExtras";

const ERROR_CLS =
  "rounded-[10px] border border-bad/40 bg-bad/10 px-3.5 py-2.5 text-sm font-semibold text-bad";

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
    <AuthLayout
      panelTitle="Continua de onde paraste."
      panelText="Os teus projectos, marcas e conteúdos — com os templates que guardaste e os rascunhos por terminar."
    >
      <h1 className="display text-3xl font-extrabold">Entrar na tua conta</h1>
      <p className="mt-2 text-sm text-ink-2">Bem-vindo de volta. Continua de onde paraste.</p>

      <div className="mt-7 max-w-sm">
        <GoogleButton label="Continuar com Google" next={next} onError={setError} />
      </div>
      <div className="max-w-sm">
        <AuthDivider />
      </div>

      <form onSubmit={submit} className="space-y-4 max-w-sm w-full">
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
        <PasswordInput
          label="Palavra-passe"
          name="password"
          autoComplete="current-password"
          required
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && (
          <p role="alert" className={ERROR_CLS}>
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
    </AuthLayout>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
