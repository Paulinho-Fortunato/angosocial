import { ConnectionsClient } from "./ConnectionsClient";

export const instant = false;

export default function LigacoesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Ligações</h1>
        <p className="mt-1 max-w-3xl text-sm text-ink-2">
          Autoriza as tuas contas profissionais através da Meta para consultar os dados que permitires. A leitura de perfis públicos para análise de concorrência pode ser limitada pelas redes.
        </p>
      </div>
      <ConnectionsClient />
    </div>
  );
}
