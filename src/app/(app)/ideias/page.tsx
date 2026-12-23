import { createClient } from "@/lib/supabase/server";
import type { Brand } from "@/lib/types";
import { IdeasClient } from "./IdeasClient";

export const instant = false;

export default async function IdeiasPage() {
  const supabase = await createClient();
  const { data: brands } = await supabase.from("brands").select("*").order("name");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Gerador de ideias</h1>
        <p className="mt-1 max-w-3xl text-sm text-ink-2">
          Temas, formatos, datas do calendário angolano e perguntas para a audiência — para nunca ficares sem conteúdo.
          Escolhe as que servem e transforma-as em rascunhos num clique.
        </p>
      </div>
      <IdeasClient brands={(brands ?? []) as Brand[]} />
    </div>
  );
}
