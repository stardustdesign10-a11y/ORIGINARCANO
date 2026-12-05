import { NextResponse } from "next/server";

/**
 * FASE 2/3 — Webhook do provedor de pagamento (Pix, cartão).
 *
 * Fluxo que será implementado:
 *  1. Ler o corpo BRUTO e conferir a assinatura do provedor (segredo em variável de ambiente).
 *  2. Gravar o evento em payment_events (unique provider + provider_event_id) para
 *     processar cada evento uma única vez (idempotência).
 *  3. Atualizar payments.status e orders.status; registrar em order_status_history.
 *  4. Pagamento aprovado   -> chamar commit_stock(order_id) e enfileirar e-mail de confirmação.
 *     Pagamento recusado ou expirado -> chamar release_stock(order_id).
 *  5. Responder 200 rapidamente.
 */
export async function POST() {
  return NextResponse.json({ error: "Integração de pagamentos ainda não ativada." }, { status: 501 });
}
