import type { Metadata } from "next";
import { redirect } from "next/navigation";
import PublicHeader from "@/components/PublicHeader";
import Flash from "@/components/Flash";
import { requireCustomer } from "@/lib/account";
import { loadCheckoutCart, maskZip, storeOpen } from "@/lib/checkout";
import { applyCoupon, COUPON_ERRORS } from "@/lib/coupons";
import { getShippingConfig, quoteShipping } from "@/lib/shipping";
import { formatBRL } from "@/lib/format";
import { placeOrder } from "../actions";

export const metadata: Metadata = { title: "Revisar pedido", robots: { index: false } };

const ERROS: Record<string, string> = { ...COUPON_ERRORS, estoque: "Algum item acabou de esgotar. Revise o carrinho.", falha: "Não foi possível criar o pedido. Tente de novo." };

export default async function Page({ searchParams }: { searchParams: Promise<{ endereco?: string; cupom?: string; erro?: string }> }) {
  if (!storeOpen()) redirect("/checkout");
  const sp = await searchParams;
  const { sb, user } = await requireCustomer("/checkout");
  const { items, subtotal, couponLines } = await loadCheckoutCart();

  const { data: addr } = /^[0-9a-f-]{36}$/i.test(sp.endereco ?? "")
    ? await sb.from("addresses").select("*").eq("id", sp.endereco!).eq("user_id", user.id).maybeSingle()
    : { data: null };
  if (!addr) redirect("/checkout");

  let discount = 0;
  let couponErr = "";
  const code = (sp.cupom ?? "").trim();
  if (code) {
    const r = await applyCoupon(code, couponLines);
    if (r.ok) discount = r.discountCents;
    else couponErr = r.reason;
  }
  const ship = quoteShipping(await getShippingConfig(), subtotal - discount);
  const total = subtotal - discount + ship.cents;

  return (
    <>
      <PublicHeader />
      <main className="shop narrow">
        <p className="mono">Etapa 2 de 3 · Entrega, cupom e resumo</p>
        <h1>Revisar pedido</h1>
        <Flash erro={couponErr || sp.erro} map={ERROS} />

        <section className="acct">
          <h2>Entrega</h2>
          <p>{addr.recipient}<br />{addr.street}, {addr.number}{addr.complement ? ` - ${addr.complement}` : ""}<br />{addr.district} · {addr.city}/{addr.state} · CEP {maskZip(addr.zip_code)}</p>
          <p><a href="/checkout">Trocar endereço</a></p>
          <p className="mono">{ship.method}: {ship.cents === 0 ? "grátis" : formatBRL(ship.cents)}</p>
        </section>

        <section className="acct">
          <h2>Cupom</h2>
          <form method="get" className="row">
            <input type="hidden" name="endereco" value={addr.id} />
            <label><span className="mono">Código</span><input name="cupom" defaultValue={code} maxLength={40} /></label>
            <button className="btn o" type="submit">Aplicar</button>
          </form>
        </section>

        <section className="acct">
          <h2>Resumo</h2>
          {items.map((i) => (
            <p key={i.variantId} className="mono">{i.qty} × {i.name} ({i.size} · {i.color}) — {formatBRL(i.unitCents * i.qty)}</p>
          ))}
          <p className="mono">Subtotal: {formatBRL(subtotal)}</p>
          {discount > 0 && <p className="mono">Desconto: −{formatBRL(discount)}</p>}
          <p className="mono">Frete: {ship.cents === 0 ? "grátis" : formatBRL(ship.cents)}</p>
          <p className="total mono"><b>Total: {formatBRL(total)}</b></p>
          <form action={placeOrder}>
            <input type="hidden" name="endereco" value={addr.id} />
            <input type="hidden" name="cupom" value={discount > 0 ? code : ""} />
            <button className="btn" type="submit">Confirmar pedido e ir ao pagamento</button>
          </form>
          <p><small>Ao confirmar, reservamos as peças por 30 minutos. Os preços e o estoque são conferidos de novo no servidor.</small></p>
        </section>
      </main>
    </>
  );
}
