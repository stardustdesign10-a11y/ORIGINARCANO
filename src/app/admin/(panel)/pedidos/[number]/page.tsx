import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { adminClient } from "@/lib/supabase/admin";
import Flash from "@/components/Flash";
import { formatBRL } from "@/lib/format";
import { NEXT_STATUS, ORDER_STATUS } from "@/lib/orders";
import { cancelOrderAdmin, changeStatus } from "../actions";

const ERROS: Record<string, string> = {
  transicao: "Essa mudança de status não é permitida a partir do status atual.",
  rastreio: "Informe a transportadora e o código de rastreamento para marcar como enviado.",
  concorrencia: "O pedido mudou enquanto você olhava. Confira o status e tente de novo.",
  dados: "Dados inválidos.",
};

export default async function Pedido({ params, searchParams }: { params: Promise<{ number: string }>; searchParams: Promise<{ ok?: string; erro?: string }> }) {
  await requireStaff(["operations"]);
  const { number } = await params;
  const sp = await searchParams;
  if (!/^\d{1,12}$/.test(number)) notFound();
  const sb = adminClient();
  const { data: o } = await sb.from("orders").select("*, order_items(*), payments(*), shipments(*)").eq("number", Number(number)).maybeSingle();
  if (!o) notFound();
  const [{ data: hist }, { data: prof }] = await Promise.all([
    sb.from("order_status_history").select("from_status,to_status,note,created_at").eq("order_id", o.id).order("created_at"),
    sb.from("profiles").select("full_name,phone").eq("id", o.user_id).maybeSingle(),
  ]);
  let email = "";
  try { email = (await sb.auth.admin.getUserById(o.user_id)).data.user?.email ?? ""; } catch { /* sem e-mail */ }
  const a = o.shipping_address as any;
  const ship: any = Array.isArray(o.shipments) ? o.shipments[0] : o.shipments;
  const nexts = NEXT_STATUS[o.status] ?? [];

  return (
    <>
      <p className="mono"><a href="/admin/pedidos">← Pedidos</a></p>
      <h1>Pedido #{o.number}</h1>
      <Flash ok={sp.ok} erro={sp.erro} map={ERROS} okText="Pedido atualizado." />
      <p className="mono">{ORDER_STATUS[o.status] ?? o.status} · {new Date(o.created_at).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}</p>

      <section className="acct">
        <h2>Cliente e entrega</h2>
        <p>{prof?.full_name ?? "—"} · {email || "—"} · {prof?.phone ?? "sem telefone"}</p>
        <p>{a.recipient}<br />{a.street}, {a.number}{a.complement ? ` - ${a.complement}` : ""}<br />{a.district} · {a.city}/{a.state} · CEP {a.zip_code}</p>
        {ship?.tracking_code && <p className="mono">{ship.carrier} · {ship.tracking_code}</p>}
      </section>

      <section className="acct">
        <h2>Itens</h2>
        <table>
          <thead><tr><th>Produto</th><th>SKU</th><th>Variante</th><th>Qtd.</th><th>Unit.</th></tr></thead>
          <tbody>{(o.order_items ?? []).map((i: any) => (
            <tr key={i.id}><td>{i.product_name}</td><td>{i.sku}</td><td>{i.size} / {i.color}</td><td>{i.quantity}</td><td>{formatBRL(i.unit_cents)}</td></tr>
          ))}</tbody>
        </table>
        <p className="mono">Subtotal {formatBRL(o.subtotal_cents)} · Frete {formatBRL(o.shipping_cents)} · Desconto −{formatBRL(o.discount_cents)} · <b>Total {formatBRL(o.total_cents)}</b></p>
        {(o.payments ?? []).map((p: any) => <p key={p.id} className="mono">Pagamento {p.provider} · {p.status} · {formatBRL(p.amount_cents)}</p>)}
      </section>

      {(nexts.length > 0 || o.status === "awaiting_payment") && (
        <section className="acct">
          <h2>Ações</h2>
          {nexts.map((to) => (
            <form key={to} action={changeStatus} className="row">
              <input type="hidden" name="number" value={o.number} />
              <input type="hidden" name="to" value={to} />
              {to === "shipped" && (
                <>
                  <label><span className="mono">Transportadora</span><input name="carrier" maxLength={60} /></label>
                  <label><span className="mono">Código de rastreamento</span><input name="tracking" maxLength={60} /></label>
                </>
              )}
              <label><span className="mono">Observação</span><input name="note" maxLength={200} /></label>
              <button className="btn" type="submit">Marcar como: {ORDER_STATUS[to]}</button>
            </form>
          ))}
          {o.status === "awaiting_payment" && (
            <form action={cancelOrderAdmin}><input type="hidden" name="number" value={o.number} /><button className="btn o" type="submit">Cancelar pedido (libera o estoque)</button></form>
          )}
        </section>
      )}

      <section className="acct">
        <h2>Histórico</h2>
        {(hist ?? []).map((h, i) => (
          <p key={i} className="mono">{new Date(h.created_at).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })} · {h.from_status ? `${ORDER_STATUS[h.from_status]} → ` : ""}{ORDER_STATUS[h.to_status]}{h.note ? ` · ${h.note}` : ""}</p>
        ))}
      </section>
    </>
  );
}
