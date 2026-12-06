import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";

export const metadata: Metadata = { title: "Política de Privacidade" };

export default function Page() {
  return (
    <LegalPage
      title="Política de Privacidade"
      sections={[
        { h: "Responsável pelo tratamento", p: ["O tratamento é realizado pela pessoa responsável pela operação do site e da marca ARCANO, que atua como controladora para os dados descritos nesta página. A identificação legal completa da controladora e um canal dedicado para privacidade ainda precisam ser publicados; use o contato informado na página inicial até lá."] },
        { h: "Dados tratados nesta fase", p: ["No pré-lançamento, recebemos o endereço de e-mail informado voluntariamente e registramos a data do consentimento, a origem do cadastro e, se solicitado, a retirada do consentimento. Não solicitamos dados de pagamento, documentos, endereço ou dados sensíveis para entrar na lista."] },
        { h: "Finalidade e base legal", p: ["Usamos o e-mail exclusivamente para enviar avisos sobre o lançamento da ARCANO, com base no consentimento (art. 7º, I, da Lei nº 13.709/2018 — LGPD). O consentimento é opcional e não condiciona o acesso ao restante do site."] },
        { h: "Compartilhamento e armazenamento", p: ["O cadastro é armazenado no Supabase e o site é hospedado na Cloudflare. O envio de mensagem de boas-vindas pode ser ativado por um serviço de e-mail configurado pela operação. Esses prestadores recebem apenas os dados necessários para prestar seus serviços. Não vendemos os dados da lista."] },
        { h: "Retenção e retirada do consentimento", p: ["Mantemos o cadastro enquanto os avisos de pré-lançamento forem necessários ou até a retirada do consentimento. Você pode retirar o consentimento ou solicitar a exclusão pelo contato informado na página inicial; a equipe também pode registrar o cancelamento da inscrição no painel administrativo."] },
        { h: "Seus direitos", p: ["Nos termos do art. 18 da LGPD, você pode solicitar confirmação e acesso ao tratamento, correção, anonimização, bloqueio, eliminação, portabilidade quando aplicável, informação sobre compartilhamentos e revogação do consentimento. Faça o pedido pelo contato publicado na página inicial."] },
        { h: "Cookies e tecnologias semelhantes", p: ["O site usa armazenamento local do navegador para lembrar preferências visuais, como a escolha entre os modos dia e noite. A hospedagem pode processar dados técnicos necessários para entregar e proteger o site. Não usamos esses dados para criar um perfil de marketing nesta fase."] },
        { h: "Segurança e alterações", p: ["O acesso administrativo é restrito à equipe autorizada e o cadastro é gravado pelo servidor. Nenhuma medida elimina todos os riscos de segurança. Podemos atualizar esta política; a versão vigente será publicada nesta página."] },
        { h: "Escopo", p: ["Esta política descreve apenas o pré-lançamento. Se a loja passar a coletar dados para contas ou pedidos, as finalidades, bases legais, prazos e compartilhamentos correspondentes serão informados antes dessas operações começarem."] },
      ]}
    />
  );
}
