import type { Metadata } from "next";

export const metadata: Metadata = { title: "Nova palavra-passe" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
