import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import "./globals.css";

const archivo = Archivo({
  subsets: ["latin", "latin-ext"],
  variable: "--font-arquivo",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "AngoSocial — Publicações profissionais para as tuas redes sociais",
    template: "%s · AngoSocial",
  },
  description:
    "Templates editáveis, organização de conteúdos e ferramentas inteligentes para criares uma presença digital consistente no Instagram e Facebook.",
  icons: { icon: "/angosocial-app-icon.png" },
};

const themeScript = `
try {
  var t = localStorage.getItem("as-theme");
  if (t === "dark" || (!t && matchMedia("(prefers-color-scheme: dark)").matches)) {
    document.documentElement.classList.add("dark");
  }
} catch (e) {}
`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt" className={archivo.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {/* fundo do tema logo no primeiro paint, antes de o CSS global
            chegar (evita o flash branco em ligações lentas) */}
        <style>{`html{background:#f7f8fc}html.dark{background:#12141a}`}</style>
        {/* fontes usadas nos templates — carregadas globalmente para as pré-visualizações */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;500;600;700;800&family=Bebas+Neue&family=Playfair+Display:wght@400;700&family=Lora:wght@400;600&family=Caveat:wght@500;700&family=Fredoka:wght@400;600;700&display=swap"
        />
      </head>
      <body className="min-h-dvh font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
