import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Editor } from "@/components/editor/Editor";
import type { Post } from "@/lib/types";

export default async function EditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("posts").select("*").eq("id", id).maybeSingle();

  if (!data) notFound();

  return <Editor post={data as Post} />;
}

// rota dinâmica (cookies/sessão) — bloqueia o prerender de propósito
export const instant = false;
