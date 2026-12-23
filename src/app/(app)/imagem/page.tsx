import { createClient } from "@/lib/supabase/server";
import type { Brand } from "@/lib/types";
import { ImageToolsClient } from "./ImageToolsClient";

export const instant = false;

export default async function ImagemPage() {
  const supabase = await createClient();
  const { data: brands } = await supabase.from("brands").select("*").order("name");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Ferramentas de imagem</h1>
        <p className="mt-1 max-w-3xl text-sm text-ink-2">
          Remover fundo, redimensionar para os formatos das redes, melhorar nitidez e criar variações visuais com a cor da
          marca. Tudo no navegador, sem gastar pedidos de IA. Estas ferramentas também estão dentro do editor — botão
          «Imagem: fundo, formatos, nitidez e variações» — para substituir ou inserir directamente na publicação.
        </p>
      </div>
      <ImageToolsClient brands={(brands ?? []) as Brand[]} />
    </div>
  );
}
