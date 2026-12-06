import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";

export const metadata: Metadata = { title: "Política de Privacidade" };

export default function Page() {
  return (
    <LegalPage
      title="Política de Privacidade"
      sections={[
        { h: "Quem somos", p: ["[RAZÃO SOCIAL], CNPJ [CNPJ], com sede em [ENDEREÇO], é a responsável pelo tratamento dos seus dados (controladora, conforme a Lei nº 13.709/2018, a LGPD)."] },
        { h: "Quais dados coletamos", p: ["Hoje, apenas o seu e-mail, quando você pede para ser avisado do lançamento. Quando a loja abrir, também poderemos coletar nome, endereço de entrega, telefone, CPF (se necessário para pagamento ou nota fiscal) e dados dos pedidos.", "Não armazenamos dados de cartão. O pagamento é processado pelo provedor de pagamento."] },
        { h: "Para que usamos e em qual base legal", p: ["Usamos o e-mail para avisar sobre o lançamento da ARCANO. A base legal é o seu consentimento (art. 7º, I, da LGPD), que você pode retirar a qualquer momento."] },
        { h: "Com quem compartilhamos", p: ["Com os prestadores que fazem o site funcionar: hospedagem, banco de dados e envio de e-mails. Eles só tratam os dados para nos prestar o serviço. Não vendemos seus dados."] },
        { h: "Por quanto tempo guardamos", p: ["Até você pedir a exclusão ou cancelar o recebimento dos avisos, ou até [PRAZO] após o lançamento."] },
        { h: "Seus direitos", p: ["Você pode pedir confirmação do tratamento, acesso, correção, exclusão, portabilidade e revogação do consentimento (art. 18 da LGPD).", "Para exercer seus direitos, escreva para [E-MAIL DO ENCARREGADO]."] },
        { h: "Cookies", p: ["[DESCREVER OS COOKIES UTILIZADOS. Hoje o site usa apenas o armazenamento necessário para lembrar a escolha entre modo dia e noite.]"] },
        { h: "Segurança", p: ["Adotamos medidas técnicas para proteger seus dados, como conexão criptografada e acesso restrito ao banco de dados."] },
        { h: "Alterações", p: ["Podemos atualizar esta política. A data da última atualização fica no início desta página: [DATA]."] },
      ]}
    />
  );
}
