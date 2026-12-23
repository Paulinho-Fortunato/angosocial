import type { Metadata } from "next";

export const metadata: Metadata = { title: "Criar qualquer coisa" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
