"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button, Input } from "@/components/ui";
import { AuthLayout } from "@/components/AuthLayout";
import { AuthDivider, GoogleButton, PasswordInput } from "@/components/AuthExtras";

const ERROR_CLS =
  "rounded-[10px] border border-bad/40 bg-bad/10 px-3.5 py-2.5 text-sm font-semibold text-bad";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 6) {
      setError("A palavra-passe precisa de pelo menos 6 caracteres.");
      return;
    }
    setLoading(true);
    const supabase = createClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: name } },
    });
    if (error) {
      setLoading(false);
      const message = error.message.toLowerCase();
      if (message.includes("already") || message.includes("registered") || message.includes("already been registered")) {
        setError("Não foi possível criar a conta com este email. Tenta entrar ou recuperar a palavra-passe.");
      } else if (message.includes("password") || message.includes("weak")) {
        setError("A palavra-passe não cumpre os requisitos. Usa pelo menos 6 caracteres.");
      } else if (message.includes("email") && (message.includes("invalid") || message.includes("format"))) {
        setError("Verifica se o endereço de email está escrito correctamente.");
      } else if (message.includes("rate limit") || message.includes("too many")) {
        setError("Foram feitas demasiadas tentativas. Aguarda alguns minutos e tenta novamente.");
      } else if (message.includes("signup") && (message.includes("disabled") || message.includes("not allowed"))) {
        setError("A criação de contas está temporariamente indisponível. Tenta mais tarde.");
      } else {
        setError("Não foi possível criar a conta. Verifica os dados e tenta novamente; se continuar, contacta o suporte.");
      }
      return;
    }
    if (data.user) {
      await supabase.from("profiles").upsert({
        id: data.user.id,
        full_name: name,
        onboarding_done: false,
      });
    }
    router.push("/onboarding");
    router.refresh();
  }

  return (
    <AuthLayout
      panelTitle="Três passos até à tua primeira publicação."
      panelText="Escolhes um template grátis, editas textos e cores, e exportas ou agendas no calendário — sem cartão."
    >
      <h1 className="display text-3xl font-extrabold">Cria a tua conta grátis</h1>
      <p className="mt-2 text-sm text-ink-2">
        Sem cartão de crédito. O teu espaço fica pronto em segundos.
      </p>

      <div className="mt-7 max-w-sm">
        <GoogleButton label="Criar conta com Google" onError={setError} />
      </div>
      <div className="max-w-sm">
        <AuthDivider />
      </div>

      <form onSubmit={submit} className="space-y-4 max-w-sm w-full">
        <Input
          label="Nome"
          name="name"
          autoComplete="name"
          required
          placeholder="O teu nome ou da tua marca"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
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
          autoComplete="new-password"
          required
          hint="Mínimo de 6 caracteres."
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
          {loading ? "A criar…" : "Criar conta gratuitamente"}
        </Button>
      </form>

      <p className="mt-6 text-xs text-ink-2 max-w-sm leading-relaxed">
        Ao continuar com Google ou criares conta aceitas os{" "}
        <Link href="/termos" className="underline underline-offset-2">
          Termos
        </Link>{" "}
        e a{" "}
        <Link href="/privacidade" className="underline underline-offset-2">
          Política de privacidade
        </Link>
        .
      </p>

      <p className="mt-8 text-sm text-ink-2">
        Já tens conta?{" "}
        <Link href="/login" className="text-primary font-semibold hover:underline">
          Entrar
        </Link>
      </p>
    </AuthLayout>
  );
}
