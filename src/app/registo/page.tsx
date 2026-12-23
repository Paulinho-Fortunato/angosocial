"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button, Input } from "@/components/ui";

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
    <div className="min-h-dvh grid lg:grid-cols-2">
      <div className="flex flex-col justify-center px-6 sm:px-12 lg:px-16 py-12">
        <Link href="/" className="flex items-center gap-2.5 font-extrabold text-lg mb-10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.svg" alt="" className="w-9 h-9" />
          AngoSocial
        </Link>
        <h1 className="display text-3xl font-extrabold">
          Cria a tua conta grátis
        </h1>
        <p className="mt-2 text-sm text-ink-2">
          Sem cartão de crédito. O teu espaço fica pronto em segundos.
        </p>

        <form onSubmit={submit} className="mt-8 space-y-4 max-w-sm w-full">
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
          <Input
            label="Palavra-passe"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            hint="Mínimo de 6 caracteres."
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
            {loading ? "A criar…" : "Criar conta gratuitamente"}
          </Button>
        </form>

        <p className="mt-6 text-xs text-ink-2 max-w-sm leading-relaxed">
          Ao criar conta aceitas os{" "}
          <Link href="/termos" className="underline underline-offset-2">
            Termos
          </Link>{" "}
          e a{" "}
          <Link href="/privacidade" className="underline underline-offset-2">
            Política de privacidade
          </Link>
          . Login com Google e Apple chegam numa fase futura.
        </p>

        <p className="mt-8 text-sm text-ink-2">
          Já tens conta?{" "}
          <Link href="/login" className="text-primary font-semibold hover:underline">
            Entrar
          </Link>
        </p>
      </div>

      <div className="hidden lg:flex items-center justify-center ruled border-l border-border bg-surface/60 p-16">
        <div className="w-full max-w-md space-y-4">
          {[
            { t: "Escolhe um template", s: "Promoção de Banca · grátis" },
            { t: "Edita textos e cores", s: "Editor visual com guias" },
            { t: "Exporta ou agenda", s: "PNG · JPG · calendário" },
          ].map((s, i) => (
            <div key={s.t} className="card px-6 py-5 flex items-center gap-4">
              <span className="tnum font-extrabold text-accent text-lg">
                0{i + 1}
              </span>
              <div>
                <p className="font-bold text-sm">{s.t}</p>
                <p className="text-xs text-ink-2">{s.s}</p>
              </div>
            </div>
          ))}
          <p className="text-xs text-ink-2 text-center pt-2">
            Três passos até à tua primeira publicação.
          </p>
        </div>
      </div>
    </div>
  );
}
