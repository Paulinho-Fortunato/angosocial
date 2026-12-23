import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Termos de Serviço", description: "Termos de utilização do AngoSocial." };

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => <section className="space-y-2"><h2 className="text-lg font-bold">{title}</h2><div className="space-y-2 text-sm leading-7 text-slate-600">{children}</div></section>;

export default function TermosPage() {
  return (
    <main className="min-h-screen bg-[#f8fafc] px-5 py-12 text-slate-900">
      <article className="mx-auto max-w-3xl space-y-7 rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-12">
        <header className="space-y-3"><Link href="/" className="text-sm font-bold text-orange-600">AngoSocial</Link><h1 className="text-3xl font-extrabold">Termos de Serviço</h1><p className="text-sm text-slate-500">Última actualização: 21 de Dezembro de 2026</p></header>
        <p className="text-sm leading-7 text-slate-600">Estes termos descrevem as condições gerais de utilização do AngoSocial. Ao criar conta ou usar funcionalidades autenticadas, concorda com estes termos. Para questões de privacidade e pedidos de dados, contacte <a className="font-semibold text-orange-700 underline" href="mailto:lucreciapaulo93@gmail.com">lucreciapaulo93@gmail.com</a>. A denominação legal completa do operador ainda deve ser acrescentada antes da disponibilização comercial do serviço.</p>
        <Section title="1. O serviço"><p>O AngoSocial disponibiliza ferramentas para criar e organizar conteúdos, gerir marcas e projectos e, quando activado, ligar contas sociais através de autorização oficial. Funcionalidades podem ser alteradas, suspensas ou não estar disponíveis. A publicação automática em redes sociais não está disponível nesta versão.</p></Section>
        <Section title="2. Conta e segurança"><p>Forneça informação verdadeira, mantenha o acesso à conta seguro e notifique o operador se suspeitar de utilização não autorizada. É responsável pelas actividades realizadas na sua conta e por obter autorização para os conteúdos e contas que utiliza.</p></Section>
        <Section title="3. Conteúdo do utilizador"><p>Continua a ser titular do conteúdo que cria ou envia. Concede ao serviço apenas a autorização técnica necessária para armazenar e processar esse conteúdo a fim de prestar as funções solicitadas. Não envie conteúdo ilegal, dados de terceiros sem base legítima, malware ou material que viole direitos de terceiros.</p></Section>
        <Section title="4. Serviços de terceiros"><p>As ligações a Meta e a outros fornecedores dependem dos respectivos termos, disponibilidade, permissões e decisões de revisão. Não garantimos aprovação da Meta, acesso contínuo a APIs, métricas de terceiros ou disponibilidade de serviços externos. A autorização Meta pode ser revogada nas definições da conta Meta.</p></Section>
        <Section title="5. Planos e pagamentos"><p>Os pagamentos e subscrições não estão activos nesta versão. Não há cobrança anunciada por estes termos. Se pagamentos forem introduzidos, serão apresentados preços e condições específicos antes da compra.</p></Section>
        <Section title="6. Disponibilidade e responsabilidade"><p>O serviço é fornecido em desenvolvimento e pode sofrer interrupções. Na medida permitida pela lei aplicável, o operador não garante que o serviço esteja sempre disponível ou livre de erros. Estes termos não limitam direitos que não possam ser excluídos por lei.</p></Section>
        <Section title="7. Suspensão e eliminação"><p>O acesso pode ser suspenso para proteger o serviço, utilizadores ou cumprir a lei. Para informação sobre pedidos de eliminação consulte <Link href="/eliminacao-de-dados" className="font-semibold text-orange-700 underline">Eliminação de dados</Link>. O canal de contacto ainda precisa ser configurado pelo operador.</p></Section>
        <Section title="8. Alterações e lei aplicável"><p>Estes termos podem ser actualizados; a data no topo identifica a versão. A lei aplicável e os dados de identificação do operador devem ser completados antes de uso comercial. Se uma disposição for inválida, as restantes mantêm-se na medida permitida.</p></Section>
        <footer className="border-t border-slate-200 pt-5 text-sm text-slate-500"><Link href="/privacidade" className="font-semibold text-orange-700 underline">Política de Privacidade</Link> · <Link href="/eliminacao-de-dados" className="font-semibold text-orange-700 underline">Eliminação de dados</Link></footer>
      </article>
    </main>
  );
}
