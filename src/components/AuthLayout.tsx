import Link from "next/link";
import { CanvasRenderer } from "@/components/CanvasRenderer";
import { IconCheck } from "@/components/icons";
import { HERO_POST } from "@/lib/landing-data";

/**
 * Moldura partilhada das telas de entrada/registo/recuperação:
 * formulário à esquerda, painel de marca com o template de
 * demonstração real à direita (ecrãs largos).
 */
export function AuthLayout({
  children,
  panelTitle,
  panelText,
}: {
  children: React.ReactNode;
  panelTitle: string;
  panelText: string;
}) {
  return (
    <div className="min-h-dvh grid lg:grid-cols-2">
      <div className="flex flex-col justify-center px-6 sm:px-12 lg:px-16 py-12">
        <div className="w-full max-w-sm mx-auto">
          <Link href="/" className="flex items-center gap-2.5 font-extrabold text-lg mb-10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.svg" alt="" className="w-9 h-9" />
            AngoSocial
          </Link>
          {children}
          <p className="mt-12 text-xs text-ink-2">© 2026 AngoSocial · Feito para negócios lusófonos</p>
        </div>
      </div>

      <div className="hidden lg:block relative overflow-hidden border-l border-border bg-surface/60">
        <div className="absolute inset-0 overflow-y-auto">
          <div className="flex min-h-full flex-col items-center justify-center gap-7 p-10 xl:p-16">
            <div className="relative w-full max-w-[330px]">
              <div aria-hidden className="absolute -inset-6 rounded-full bg-primary/20 blur-2xl" />
              <div className="relative -rotate-1 rounded-2xl overflow-hidden border border-border shadow-[var(--shadow-card)]">
                <CanvasRenderer doc={HERO_POST} width={1080} height={1080} />
              </div>
              <span className="absolute -right-3 top-5 rotate-2 rounded-full border border-ok/40 bg-ok/15 px-2.5 py-1 text-[11px] font-extrabold text-ok shadow-[var(--shadow-card)]">
                Grátis
              </span>
            </div>
            <div className="max-w-md text-center">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-ink-2">
                Do template à publicação
              </p>
              <h2 className="display mt-3 text-2xl font-extrabold leading-tight">{panelTitle}</h2>
              <p className="mt-3 text-sm leading-relaxed text-ink-2">{panelText}</p>
              <ul className="mt-5 space-y-2 text-left text-sm text-ink-2 max-w-[310px] mx-auto">
                {[
                  "Textos, cores e imagens editáveis",
                  "Exporta PNG/JPG em segundos",
                  "Sem publicação automática — o calendário organiza",
                ].map((t) => (
                  <li key={t} className="flex gap-2.5 items-start">
                    <span className="text-primary mt-0.5 shrink-0">
                      <IconCheck width={16} height={16} />
                    </span>
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
