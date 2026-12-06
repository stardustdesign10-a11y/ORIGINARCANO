export const ORDER_STATUS: Record<string, string> = {
  awaiting_payment: "Aguardando pagamento",
  paid: "Pago",
  preparing: "Em separação",
  shipped: "Enviado",
  in_transit: "A caminho",
  delivered: "Entregue",
  cancelled: "Cancelado",
  refunded: "Reembolsado",
};

/** Mudanças de status permitidas à equipe (pagamento e cancelamento têm fluxo próprio). */
export const NEXT_STATUS: Record<string, string[]> = {
  paid: ["preparing"],
  preparing: ["shipped"],
  shipped: ["in_transit", "delivered"],
  in_transit: ["delivered"],
};
