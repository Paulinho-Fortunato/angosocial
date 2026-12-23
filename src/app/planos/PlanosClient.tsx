import Link from "next/link";

export function PlanosClient() {
  return (
    <section className="card mx-auto max-w-2xl p-6 text-center sm:p-10">
      <p className="text-xs font-extrabold uppercase tracking-widest text-primary">Disponibilidade</p>
      <h2 className="display mt-3 text-2xl font-extrabold">Pagamentos ainda indisponíveis</h2>
      <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">
        Não estamos a cobrar subscrições neste momento. Por isso, não apresentamos preços nem limites comerciais que ainda não estejam activos.
      </p>
      <Link href="/registo" className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground transition hover:opacity-90">
        Criar conta
      </Link>
    </section>
  );
}
