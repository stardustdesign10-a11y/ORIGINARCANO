import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";

export const metadata: Metadata = { title: "Termos de Uso" };

export default function Page() {
  return (
    <LegalPage
      title="Termos de Uso"
      sections={[
        { h: "Escopo e aceitação", p: ["Estes termos regem o uso do site público ARCANO durante o pré-lançamento. Ao navegar ou enviar seu e-mail para receber avisos, você concorda com estas condições e com a Política de Privacidade."] },
        { h: "Serviço disponível", p: ["Nesta fase, o site apresenta informações institucionais e permite solicitar avisos sobre o lançamento. Não há oferta ou conclusão de compras por meio destas páginas de pré-lançamento; preços, disponibilidade, frete e pagamento não são anunciados aqui."] },
        { h: "Lista de avisos", p: ["O cadastro é voluntário, requer um endereço de e-mail válido e seu consentimento para receber comunicações sobre o lançamento. Você pode retirar o consentimento pelo canal de contato publicado na página inicial."] },
        { h: "Conteúdo e propriedade intelectual", p: ["Textos, imagens, marcas, ilustrações e demais materiais do site são protegidos pela legislação aplicável. Não copie, distribua ou utilize esses materiais comercialmente sem autorização de seus titulares."] },
        { h: "Uso permitido e disponibilidade", p: ["Não use o site para atividades ilícitas, tentativas de acesso não autorizado ou envio automatizado abusivo. O site pode ficar temporariamente indisponível para manutenção ou por motivos técnicos."] },
        { h: "Lançamento da loja", p: ["Antes de abrir vendas, a ARCANO publicará as condições próprias de oferta, preço, pagamento, entrega, cancelamento e atendimento. Estes termos não substituem as informações que deverão acompanhar cada oferta nem limitam direitos garantidos pela legislação de defesa do consumidor."] },
        { h: "Contato e legislação", p: ["Para dúvidas, use o canal de atendimento informado na página inicial. Aplicam-se as leis brasileiras, preservados os direitos assegurados a consumidores e o acesso aos órgãos e foros competentes."] },
      ]}
    />
  );
}
