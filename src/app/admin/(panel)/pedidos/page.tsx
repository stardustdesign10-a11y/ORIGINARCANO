import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { adminClient } from "@/lib/supabase/admin";
import { formatBRL } from "@/lib/format";
import { ORDER_STATUS } from "@/lib/orders";

export default async function Pedidos({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; erro?: string }> }) {
  await requireStaff(["operations"]);
  const sp = await searchParams;
  let query = adminClient().from("orders").select("number,status,total_cents,created_at").order("created_at", { ascending: false }).limit(100);
  if (sp.status && ORDER_STATUS[sp.status]) query = query.eq("status", sp.status);
  const n = Number((sp.q ?? "").replace(/\D/g, ""));
  if (sp.q && Number.isInteger(n) && n > 0) query = query.eq("number", n);
  const { data } = await query;
  return (
    <>
      <p className="mono">Operacional</p>
      <h1>Pedidos</h1>
      {sp.erro && <p className="msg">Não foi possível concluir a ação.</p>}
      <form style={{ display: "flex", gap: 8, maxWidth: 560, margin: "16px 0" }}>
        <input name="q" defaultValue={sp.q ?? ""} placeholder="Número do pedido" inputMode="numeric" />
        <select name="status" defaultValue={sp.status ?? ""}>
          <option value="">Todos</option>
          {Object.entries(ORDER_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <button className="btn o" type="submit">Filtrar</button>
      </form>
      <table>
        <thead><tr><th>Pedido</th><th>Data</th><th>Status</th><th>Total</th></tr></thead>
        <tbody>
          {(data ?? []).map((o) => (
            <tr key={o.number}>
              <td><Link href={`/admin/pedidos/${o.number}`}>#{o.number}</Link></td>
              <td>{new Date(o.created_at).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}</td>
              <td>{ORDER_STATUS[o.status] ?? o.status}</td>
              <td>{formatBRL(o.total_cents)}</td>
            </tr>
          ))}
          {(data ?? []).length === 0 && <tr><td colSpan={4}>Nenhum pedido.</td></tr>}
        </tbody>
      </table>
    </>
  );
}
