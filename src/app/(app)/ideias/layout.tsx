import type { Metadata } from "next";

export const metadata: Metadata = { title: "Gerador de ideias" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
