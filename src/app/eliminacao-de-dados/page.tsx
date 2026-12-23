import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Eliminação de Dados", description: "Como pedir a eliminação dos dados associados à sua conta AngoSocial." };

export default function EliminacaoPage() {
  return (
    <main className="min-h-screen bg-[#f8fafc] px-5 py-12 text-slate-900">
      <article className="mx-auto max-w-3xl space-y-7 rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-12">
        <header className="space-y-3"><Link href="/" className="text-sm font-bold text-orange-600">AngoSocial</Link><h1 className="text-3xl font-extrabold">Eliminação de dados do utilizador</h1><p className="text-sm text-slate-500">Instruções actualizadas em 21 de Dezembro de 2026</p></header>
        <p className="text-sm leading-7 text-slate-600">Pode solicitar a eliminação da conta e dos dados associados, incluindo conteúdo guardado e dados de ligação Meta, sujeitos a retenções exigidas por lei. Desligar a conta Meta revoga a ligação, mas não equivale por si só à eliminação de todos os dados AngoSocial.</p>
        <section className="space-y-3"><h2 className="text-lg font-bold">Como pedir</h2><ol className="list-decimal space-y-2 pl-5 text-sm leading-7 text-slate-600"><li>Tenha à mão o endereço de email usado na conta AngoSocial.</li><li>Peça a eliminação da conta e dos dados, identificando-se pelo email da conta; não envie palavras-passe, tokens ou o App Secret Meta.</li><li>O operador deverá verificar que controla a conta, confirmar o pedido e eliminar os dados abrangidos, comunicando eventuais excepções legais.</li></ol></section>
        <section className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-700"><strong>Contacto para pedidos:</strong> envie o pedido para <a className="font-semibold text-orange-700 underline" href="mailto:lucreciapaulo93@gmail.com?subject=Pedido%20de%20elimina%C3%A7%C3%A3o%20de%20dados">lucreciapaulo93@gmail.com</a> a partir do email associado à conta. O operador poderá pedir informação estritamente necessária para confirmar a titularidade. Esta página não promete um prazo específico; guarde a confirmação da sua mensagem. Não envie palavras-passe, tokens nem o App Secret da Meta.</section>
        <p className="text-sm leading-7 text-slate-600">Se autorizou a ligação Meta, também pode remover o acesso em <strong>Facebook → Definições → Aplicações e sites</strong>. Isso impede acessos futuros pela autorização, mas não elimina automaticamente os dados já guardados no AngoSocial; solicite também a eliminação pelo canal oficial quando este estiver disponível.</p>
        <p className="text-sm text-slate-500">Consulte a <Link href="/privacidade" className="font-semibold text-orange-700 underline">Política de Privacidade</Link>.</p>
      </article>
    </main>
  );
}
