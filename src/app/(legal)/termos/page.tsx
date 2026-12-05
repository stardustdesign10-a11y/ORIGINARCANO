import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";

export const metadata: Metadata = { title: "Termos de Uso" };

export default function Page() {
  return (
    <LegalPage
      title="Termos de Uso"
      sections={[
        { h: "Aceitação", p: ["Ao usar este site, você concorda com estes termos. Se não concordar, não utilize o site."] },
        { h: "Sobre o site", p: ["O site da ARCANO apresenta a marca e, futuramente, venderá produtos. Enquanto a loja não abrir, ele funciona como página de pré-lançamento."] },
        { h: "Propriedade intelectual", p: ["A marca ARCANO, a logo, os textos, as imagens e a identidade visual pertencem a [RAZÃO SOCIAL]. É proibido copiar ou reproduzir sem autorização."] },
        { h: "Compras", p: ["[DESCREVER PREÇOS, PRAZOS, FORMAS DE PAGAMENTO, ENTREGA E CANCELAMENTO QUANDO A LOJA ABRIR.]"] },
        { h: "Atendimento", p: ["Fale com a gente em [E-MAIL DE ATENDIMENTO] ou [TELEFONE]."] },
        { h: "Lei aplicável", p: ["Estes termos seguem a legislação brasileira. Fica eleito o foro de [CIDADE/UF] para resolver conflitos, ressalvados os direitos do consumidor."] },
      ]}
    />
  );
}
