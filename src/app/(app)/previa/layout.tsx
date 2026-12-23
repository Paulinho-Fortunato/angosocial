import type { Metadata } from "next";

export const metadata: Metadata = { title: "Pré-visualização do feed" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
