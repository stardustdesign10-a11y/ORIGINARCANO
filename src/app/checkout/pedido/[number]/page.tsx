import type { Metadata } from "next";
import { redirect } from "next/navigation";
import PublicHeader from "@/components/PublicHeader";
import Flash from "@/components/Flash";
import { requireCustomer } from "@/lib/account";
import { adminClient } from "@/lib/supabase/admin";
import { paymentsSimulated, maskZip } from "@/lib/checkout";
import { formatBRL } from "@/lib/format";
import { ORDER_STATUS } from "@/lib/orders";
import { cancelMyOrder, simulatePayment } from "../../actions";

export const metadata: Metadata = { title: "Pagamento", robots: { index: false } };

export default async function Page({ params, searchParams }: { params: Promise<{ number: string }>; searchParams: Promise<{ erro?: string }> }) {
  const { number } = await params;
  const sp = await searchParams;
  const { sb, user } = await requireCustomer(`/checkout/pedido/${number}`);
  if (!/^\d{1,12}$/.test(number)) redirect("/conta/pedidos");

  let { data: o } = await sb.from("orders").select("*, order_items(*)").eq("number", Number(number)).eq("user_id", user.id).maybeSingle();
  if (!o) redirect("/conta/pedidos");

  // Reserva vencida: libera as peças e cancela o pedido.
  if (o.status === "awaiting_payment" && o.reserved_until && new Date(o.reserved_until) < new Date()) {
    await adminClient().rpc("cancel_order", { p_order: o.id, p_note: "reserva expirada", p_user: null });
    o = { ...o, status: "cancelled" };
  }
  const a = o.shipping_address as any;
  const waiting = o.status === "awaiting_payment";

  return (
    <>
      <PublicHeader />
      <main className="shop narrow">
        <p className="mono">Etapa 3 de 3 · Pagamento</p>
        <h1>Pedido #{o.number}</h1>
        <Flash erro={sp.erro} map={{ expirado: "A reserva deste pedido expirou. Monte o carrinho de novo." }} />
        <p className="mono">Status: {ORDER_STATUS[o.status] ?? o.status}</p>

        <section className="acct">
          <h2>Itens</h2>
          {(o.order_items ?? []).map((i: any) => (
            <p key={i.id} className="mono">{i.quantity} × {i.product_name} ({i.size} · {i.color}) — {formatBRL(i.unit_cents * i.quantity)}</p>
          ))}
          <p className="mono">Subtotal: {formatBRL(o.subtotal_cents)}</p>
          {o.discount_cents > 0 && <p className="mono">Desconto: −{formatBRL(o.discount_cents)}</p>}
          <p className="mono">Frete: {o.shipping_cents === 0 ? "grátis" : formatBRL(o.shipping_cents)}</p>
          <p className="total mono"><b>Total: {formatBRL(o.total_cents)}</b></p>
          <p><small>{a.recipient} · {a.street}, {a.number} · {a.district} · {a.city}/{a.state} · CEP {maskZip(a.zip_code)}</small></p>
        </section>

        {waiting && (
          <section className="acct">
            <h2>Pagamento</h2>
            <p>As peças estão reservadas até {new Date(o.reserved_until).toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" })}.</p>
            {paymentsSimulated() ? (
              <form action={simulatePayment}>
                <input type="hidden" name="number" value={o.number} />
                <p className="msg">Ambiente de teste: nenhum valor será cobrado.</p>
                <button className="btn" type="submit">Simular pagamento aprovado</button>
              </form>
            ) : (
              <p className="msg">O pagamento online ainda não está disponível. Seu pedido fica reservado até o horário acima.</p>
            )}
            <form action={cancelMyOrder}><input type="hidden" name="number" value={o.number} /><button className="btn o" type="submit">Cancelar pedido</button></form>
          </section>
        )}
        {o.status === "paid" && <p className="msg">Pagamento confirmado. Obrigado! Você acompanha o pedido em <a href="/conta/pedidos">Meus pedidos</a>.</p>}
        {o.status === "cancelled" && <p className="msg">Este pedido foi cancelado e as peças voltaram ao estoque. <a href="/loja">Ver as peças</a></p>}
      </main>
    </>
  );
}
