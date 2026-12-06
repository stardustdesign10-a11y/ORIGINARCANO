import type { Metadata } from "next";
import PublicHeader from "@/components/PublicHeader";
import Soon from "@/components/Soon";
import { requireCustomer } from "@/lib/account";
import { loadCheckoutCart, maskZip, storeOpen } from "@/lib/checkout";
import { formatBRL } from "@/lib/format";

export const metadata: Metadata = { title: "Finalizar compra", robots: { index: false } };

export default async function Page() {
  if (!storeOpen()) {
    return (
      <>
        <PublicHeader />
        <main className="shop narrow"><Soon title="Finalizar compra" phase={2} items={["A finalização será liberada no lançamento da loja."]} /></main>
      </>
    );
  }
  const { sb, user } = await requireCustomer("/checkout");
  const { subtotal } = await loadCheckoutCart();
  const { data: addrs } = await sb.from("addresses").select("*").eq("user_id", user.id).order("is_default", { ascending: false }).order("created_at");

  return (
    <>
      <PublicHeader />
      <main className="shop narrow">
        <p className="mono">Etapa 1 de 3 · Endereço de entrega</p>
        <h1>Finalizar compra</h1>
        <p className="mono">Subtotal: {formatBRL(subtotal)}</p>
        {(addrs ?? []).length === 0 ? (
          <p className="msg">Você ainda não tem endereço. <a href="/conta">Cadastre um em Minha conta</a> e volte aqui.</p>
        ) : (
          <form action="/checkout/revisao" method="get">
            {(addrs ?? []).map((a: any, i: number) => (
              <label className="addr" key={a.id} style={{ display: "block" }}>
                <input type="radio" name="endereco" value={a.id} defaultChecked={i === 0} style={{ width: "auto", marginRight: 8 }} />
                <b>{a.label || a.recipient}</b><br />
                {a.recipient} · {a.street}, {a.number}{a.complement ? ` - ${a.complement}` : ""}<br />
                {a.district} · {a.city}/{a.state} · CEP {maskZip(a.zip_code)}
              </label>
            ))}
            <button className="btn" type="submit">Continuar</button>
          </form>
        )}
        <p><small><a href="/carrinho">← Voltar ao carrinho</a></small></p>
      </main>
    </>
  );
}
