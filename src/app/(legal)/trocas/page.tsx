import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";

export const metadata: Metadata = { title: "Trocas e Devoluções" };

export default function Page() {
  return (
    <LegalPage
      title="Trocas e Devoluções"
      sections={[
        { h: "Situação nesta fase", p: ["A ARCANO está em pré-lançamento e estas páginas não recebem pedidos nem pagamentos. Portanto, ainda não há trocas ou devoluções de compras realizadas por este site. As regras abaixo explicam os direitos legais que serão respeitados quando as vendas começarem."] },
        { h: "Arrependimento em compras on-line", p: ["Nas compras concluídas fora de estabelecimento comercial, o consumidor pode exercer o direito de arrependimento no prazo legal de 7 dias, contado conforme o art. 49 do Código de Defesa do Consumidor. A solicitação pode ser feita pelo canal de atendimento publicado na página inicial. A ARCANO confirmará o procedimento e a restituição integral dos valores pagos, nos termos da lei."] },
        { h: "Produto com defeito", p: ["A garantia legal e os prazos previstos no Código de Defesa do Consumidor permanecem assegurados. Se houver problema com um produto após o início das vendas, informe o número do pedido e descreva o defeito pelo canal de atendimento; a equipe orientará os próximos passos sem restringir direitos legais."] },
        { h: "Troca por tamanho ou preferência", p: ["A disponibilidade de troca por tamanho, cor ou preferência, bem como o procedimento e eventual logística reversa, será informada nas condições da loja antes de cada compra. Essa política comercial não reduzirá os direitos previstos em lei."] },
        { h: "Reembolso e atendimento", p: ["Quando houver uma compra, a forma e o prazo de restituição seguirão a legislação aplicável e as condições apresentadas no momento da oferta. Para solicitar atendimento, use o contato publicado na página inicial e tenha em mãos o número do pedido."] },
      ]}
    />
  );
}
