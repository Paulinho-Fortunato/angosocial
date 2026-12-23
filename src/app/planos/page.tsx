import Link from "next/link";
import { PlanosClient } from "./PlanosClient";

const FAQ = [
  {
    q: "Posso subscrever um plano pago?",
    a: "Ainda não. Os pagamentos e as subscrições não estão disponíveis nesta versão.",
  },
  {
    q: "A agenda publica automaticamente nas redes?",
    a: "Não. O calendário organiza datas e rascunhos; não confirma nem executa publicação automática nas redes sociais.",
  },
];

export default function PlanosPage() {
  return (
    <div className="mx-auto max-w-5xl px-5 py-16">
      <nav className="mb-10 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 font-extrabold">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.svg" alt="" className="w-8 h-8" />
          AngoSocial
        </Link>
        <div className="flex items-center gap-4 text-sm font-bold text-muted-foreground">
          <Link href="/login" className="hover:text-foreground">Entrar</Link>
          <Link href="/registo" className="rounded-xl bg-primary px-4 py-2 text-primary-foreground transition hover:opacity-90">
            Começar grátis
          </Link>
        </div>
      </nav>

      <header className="mb-10 text-center">
        <p className="mb-3 inline-block rounded-full border border-border bg-card px-3 py-1 text-xs font-extrabold uppercase tracking-widest text-primary">
          Estado dos planos
        </p>
        <h1 className="display text-4xl font-extrabold sm:text-5xl">Um plano para cada balcão</h1>
        <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
          Consulta a disponibilidade actual antes de criares a tua conta.
        </p>
      </header>

      <PlanosClient />

      <section className="mt-16">
        <h2 className="mb-6 text-center text-2xl font-extrabold">Perguntas frequentes</h2>
        <div className="mx-auto max-w-2xl space-y-3">
          {FAQ.map((f) => (
            <details key={f.q} className="card group p-4">
              <summary className="cursor-pointer list-none text-sm font-extrabold marker:hidden">
                <span className="mr-2 inline-block text-primary transition group-open:rotate-90">▸</span>
                {f.q}
              </summary>
              <p className="mt-2 pl-6 text-sm text-muted-foreground">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <footer className="mt-16 border-t border-border pt-6 text-center text-sm text-muted-foreground">
        Ainda com dúvidas? <Link href="/ajuda" className="font-bold text-primary underline-offset-2 hover:underline">Consulta a ajuda</Link>.
      </footer>
    </div>
  );
}
