import type { Metadata } from "next";
import PublicHeader from "@/components/PublicHeader";
import { requireCustomer } from "@/lib/account";
import { formatBRL } from "@/lib/format";
import { ORDER_STATUS } from "@/lib/orders";

export const metadata: Metadata = { title: "Meus pedidos", robots: { index: false } };

export default async function Page() {
  const { sb, user } = await requireCustomer("/conta/pedidos");
  const { data } = await sb.from("orders").select("number,status,total_cents,created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(50);
  return (
    <>
      <PublicHeader />
      <main className="shop narrow">
        <p className="mono"><a href="/conta">← Minha conta</a></p>
        <h1>Meus pedidos</h1>
        {(data ?? []).length === 0 && <p>Você ainda não fez pedidos. <a href="/loja">Ver as peças</a></p>}
        {(data ?? []).map((o: any) => (
          <div className="addr" key={o.number}>
            <p>
              <a href={`/checkout/pedido/${o.number}`}><b>Pedido #{o.number}</b></a><br />
              <span className="mono">{new Date(o.created_at).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })} · {ORDER_STATUS[o.status] ?? o.status} · {formatBRL(o.total_cents)}</span>
            </p>
          </div>
        ))}
      </main>
    </>
  );
}
