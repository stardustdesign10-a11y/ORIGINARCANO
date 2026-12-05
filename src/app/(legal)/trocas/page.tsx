import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";

export const metadata: Metadata = { title: "Trocas e Devoluções" };

export default function Page() {
  return (
    <LegalPage
      title="Trocas e Devoluções"
      sections={[
        { h: "Direito de arrependimento", p: ["Nas compras feitas pela internet, você pode desistir da compra em até 7 dias corridos após o recebimento do produto, sem precisar justificar (art. 49 do Código de Defesa do Consumidor). O valor pago será devolvido."] },
        { h: "Troca por tamanho ou defeito", p: ["[DEFINIR PRAZO, CONDIÇÕES DO PRODUTO E QUEM ARCA COM O FRETE DA TROCA.]"] },
        { h: "Como pedir", p: ["Abra uma solicitação na sua conta ou escreva para [E-MAIL DE ATENDIMENTO] informando o número do pedido."] },
        { h: "Reembolso", p: ["[DEFINIR PRAZO E FORMA DE REEMBOLSO PARA PIX E CARTÃO.]"] },
      ]}
    />
  );
}
