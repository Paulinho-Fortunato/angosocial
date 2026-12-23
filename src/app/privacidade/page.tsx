import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Política de Privacidade",
  description: "Informação sobre dados pessoais e privacidade no AngoSocial.",
};

const Sec = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="space-y-3">
    <h2 className="text-lg font-bold">{title}</h2>
    <div className="space-y-2 text-sm leading-7 text-slate-600">{children}</div>
  </section>
);

export default function PrivacidadePage() {
  return (
    <main className="min-h-screen bg-[#f8fafc] px-5 py-12 text-slate-900">
      <article className="mx-auto max-w-3xl space-y-8 rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-12">
        <header className="space-y-3"><Link href="/" className="text-sm font-bold text-orange-600">AngoSocial</Link><h1 className="text-3xl font-extrabold">Política de Privacidade</h1><p className="text-sm text-slate-500">Última actualização: 21 de Dezembro de 2026</p></header>
        <p className="text-sm leading-7 text-slate-600">Esta política descreve os dados tratados quando visita ou utiliza o AngoSocial. O serviço está em fase de configuração. Antes de aceitar utilizadores, o operador deve completar e publicar a sua identidade legal e um contacto de privacidade verificável. Esta página não substitui aconselhamento jurídico.</p>
        <Sec title="1. Quem trata os dados"><p>O serviço é apresentado como AngoSocial. O contacto para questões de privacidade e pedidos relativos a dados é <a className="font-semibold text-orange-700 underline" href="mailto:lucreciapaulo93@gmail.com">lucreciapaulo93@gmail.com</a>. A denominação legal completa do responsável pelo tratamento ainda não está identificada nesta página; o operador deve completá-la antes da submissão final da aplicação Meta. Não inclua dados sensíveis desnecessários.</p></Sec>
        <Sec title="2. Dados que podem ser tratados"><ul className="list-disc space-y-1 pl-5"><li>Dados de conta: endereço de email, nome de perfil e identificador de utilizador para autenticação e gestão da conta.</li><li>Conteúdo criado pelo utilizador: marcas, projectos, publicações, ficheiros, preferências e dados de calendário que guardar.</li><li>Utilização de ferramentas: registos técnicos de utilização e pedidos submetidos às ferramentas que escolher.</li><li>Quando a ligação Meta estiver configurada e autorizada: identificadores e dados de perfil/página necessários para identificar a conta escolhida. Tokens de acesso são tratados no servidor, não enviados ao browser.</li><li>Dados técnicos mínimos necessários ao funcionamento, segurança e prevenção de abuso, sujeitos à configuração dos fornecedores de alojamento.</li></ul></Sec>
        <Sec title="3. Finalidades e fundamento"><p>Os dados são utilizados para fornecer autenticação, guardar o conteúdo do utilizador, executar as funções solicitadas, manter a segurança e responder a obrigações legais. O acesso a contas Meta só deve ocorrer após consentimento explícito através do fluxo oficial da Meta. Pode retirar a autorização na área de Ligações ou nas definições da sua conta Meta.</p></Sec>
        <Sec title="4. Fornecedores e armazenamento"><p>A aplicação utiliza Supabase para autenticação, base de dados e funções de servidor e Vercel para alojamento web. Estes fornecedores podem tratar dados nos termos dos seus próprios contratos e políticas. As chaves secretas de integração são destinadas apenas ao servidor. A localização efectiva, prazos de retenção e transferências internacionais dependem da configuração dos fornecedores e devem ser confirmados pelo operador.</p></Sec>
        <Sec title="5. Conservação e segurança"><p>Os dados são conservados enquanto a conta e o conteúdo forem necessários para prestar o serviço ou cumprir obrigações legais. Não está publicado um calendário específico de retenção. Aplicam-se controlos de acesso por utilizador e medidas técnicas do serviço e dos seus fornecedores; nenhum sistema pode garantir segurança absoluta. O operador deve definir prazos de retenção e um processo de resposta a incidentes.</p></Sec>
        <Sec title="6. Os seus direitos e eliminação"><p>Pode solicitar acesso, correcção, portabilidade ou eliminação dos seus dados, e retirar consentimentos quando aplicável. Envie o pedido para <a className="font-semibold text-orange-700 underline" href="mailto:lucreciapaulo93@gmail.com">lucreciapaulo93@gmail.com</a> a partir do endereço associado à conta, indicando o direito que pretende exercer. Não envie palavras-passe, tokens ou segredos. Consulte também as <Link className="font-semibold text-orange-700 underline" href="/eliminacao-de-dados">Instruções de eliminação de dados</Link>.</p></Sec>
        <Sec title="7. Cookies e preferências"><p>A aplicação pode usar armazenamento local do navegador para guardar preferências de interface, como o tema visual, e cookies/sessão estritamente necessários para manter a autenticação. Não afirmamos utilizar cookies publicitários ou de análise sem consentimento.</p></Sec>
        <Sec title="8. Crianças e alterações"><p>O AngoSocial não é dirigido a crianças. Esta política pode ser actualizada quando as práticas e configurações mudarem; alterações materiais serão identificadas nesta página com nova data.</p></Sec>
        <footer className="border-t border-slate-200 pt-5 text-sm text-slate-500">Leia também os <Link href="/termos" className="font-semibold text-orange-700 underline">Termos de Serviço</Link> e as <Link href="/eliminacao-de-dados" className="font-semibold text-orange-700 underline">instruções de eliminação</Link>.</footer>
      </article>
    </main>
  );
}
