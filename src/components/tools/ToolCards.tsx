"use client";

import Link from "next/link";
import { Card } from "@/components/ui";
import type { Post } from "@/lib/types";

export type ToolDef = {
  key: string;
  label: string;
  blurb: string;
  detail: string;
  icon: React.ReactNode;
  href?: string;
  needsPost?: boolean;
};

const I = ({ children }: { children: React.ReactNode }) => (
  <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

export const TOOLS: ToolDef[] = [
  {
    key: "analisador",
    label: "Analisador de conteúdo",
    blurb: "Avalia características visuais e organização dos posts.",
    detail: "Contraste WCAG, margens de segurança, densidade, texto pequeno, sobreposições, legenda, hashtags e texto alternativo — com pontuação e correção automática.",
    needsPost: true,
    icon: (
      <I>
        <path d="M4 19V9M10 19V5M16 19v-6M22 19H2" />
        <circle cx="19" cy="6" r="2.2" />
      </I>
    ),
  },
  {
    key: "legendas",
    label: "Gerador de legendas",
    blurb: "Prepara textos para acompanhar publicações.",
    detail: "Três propostas em português de Angola — directa, com história e em lista — com objectivo, tom, praça, hashtags locais e chamada à acção.",
    needsPost: true,
    icon: (
      <I>
        <path d="M21 12a8 8 0 0 1-8 8H8l-4 3v-5.2A8 8 0 0 1 13 4a8 8 0 0 1 8 8Z" />
        <path d="M8.5 11h6M8.5 14.5h4" />
      </I>
    ),
  },
  {
    key: "carrossel",
    label: "Criador de carrosséis",
    blurb: "Cria sequências de publicações com vários slides.",
    detail: "Capa, páginas numeradas e fecho com chamada — em quatro estruturas: dicas, passo a passo, vendas e apresentação.",
    needsPost: true,
    icon: (
      <I>
        <rect x="2" y="6" width="10" height="12" rx="2" />
        <rect x="14" y="3" width="8" height="18" rx="2" />
      </I>
    ),
  },
  {
    key: "infografico",
    label: "Criador de infográficos",
    blurb: "Transforma números em gráficos editáveis.",
    detail: "Barras, colunas ou números grandes a partir dos teus dados; cada barra entra no canvas como elemento separado.",
    needsPost: true,
    icon: (
      <I>
        <path d="M3 20h18" />
        <rect x="5" y="11" width="3.4" height="6" rx="1" />
        <rect x="10.6" y="7" width="3.4" height="10" rx="1" />
        <rect x="16.2" y="13" width="3.4" height="4" rx="1" />
      </I>
    ),
  },
  {
    key: "redimensionar",
    label: "Redimensionamento inteligente",
    blurb: "Adapta uma publicação a vários formatos.",
    detail: "Quadrada, vertical, story, capa ou evento: a composição é recalculada com texto legível e uma cópia por formato.",
    needsPost: true,
    icon: (
      <I>
        <path d="M3 9V4h5M21 15v5h-5M3 4l6 6M21 20l-6-6" />
      </I>
    ),
  },
  {
    key: "paletas",
    label: "Gerador de paletas",
    blurb: "Harmonias de cor com HEX e RGB.",
    detail: "Sete harmonias a partir de uma cor base, cópia de um clique e aplicação directa ao fundo, ao canvas ou à marca.",
    needsPost: true,
    icon: (
      <I>
        <circle cx="12" cy="12" r="9" />
        <circle cx="9" cy="9" r="1.2" />
        <circle cx="15" cy="9.5" r="1.2" />
        <circle cx="10" cy="15" r="1.2" />
      </I>
    ),
  },
];

export function ToolCards({
  postId,
  columns = 3,
  compact,
}: {
  postId?: string | null;
  columns?: 2 | 3;
  compact?: boolean;
}) {
  return (
    <div className={columns === 2 ? "grid gap-4 sm:grid-cols-2" : "grid gap-4 sm:grid-cols-2 xl:grid-cols-3"}>
      {TOOLS.map((tool) => {
        const href = tool.href ?? (postId ? `/editor/${postId}?ferramenta=${tool.key}` : "/criar");
        const disabled = tool.needsPost && !postId;
        return (
          <Card key={tool.key} className="flex flex-col p-5">
            <div className="mb-3 grid h-11 w-11 place-items-center rounded-[12px] bg-primary-soft text-primary">
              {tool.icon}
            </div>
            <h3 className="text-[15px] font-extrabold">{tool.label}</h3>
            <p className="mt-1 text-[13px] font-semibold text-ink-2">{tool.blurb}</p>
            {!compact && <p className="mt-2 flex-1 text-xs leading-relaxed text-ink-2">{tool.detail}</p>}
            <div className={compact ? "mt-3" : "mt-4"}>
              {disabled ? (
                <span className="text-[11px] font-bold text-ink-2">Escolhe uma publicação acima</span>
              ) : (
                <Link
                  href={href}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3 text-[13px] font-semibold text-white transition hover:bg-primary-strong"
                >
                  Abrir ferramenta
                </Link>
              )}
            </div>
          </Card>
        );
      })}
    </div>
  );
}

export type PostOption = Pick<Post, "id" | "title" | "updated_at">;
