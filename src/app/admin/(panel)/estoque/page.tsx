import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { adminClient } from "@/lib/supabase/admin";
import Flash from "@/components/Flash";
import { moveStock } from "./actions";

const ERROS = {
  dados: "Confira a variante, o tipo e a quantidade.", motivo: "Explique o motivo do ajuste (mínimo 3 letras).",
  saldo: "Saldo insuficiente: a saída é maior que o disponível.", reservado: "O novo saldo não pode ser menor que a quantidade reservada em pedidos.",
  qtd: "Informe uma quantidade maior que zero.",
};
const KIND: Record<string, string> = { entry: "Entrada", exit: "Saída", adjustment: "Ajuste", reserve: "Reserva", release: "Liberação", sale: "Venda" };

export default async function Estoque({ searchParams }: { searchParams: Promise<{ ok?: string; erro?: string; f?: string }> }) {
  await requireStaff(["operations"]);
  const sp = await searchParams;
  const a = adminClient();
  const [{ data: vs }, { data: mv }] = await Promise.all([
    a.from("product_variants").select("id,sku,size,color,stock_on_hand,stock_reserved,low_stock_alert,active,products(name,code)").order("sku").limit(2000),
    a.from("inventory_movements").select("created_at,kind,quantity,reason,product_variants(sku)").order("created_at", { ascending: false }).limit(100),
  ]);
  const all = (vs ?? []).map((v: any) => ({ ...v, avail: v.stock_on_hand - v.stock_reserved }));
  const low = all.filter((v: any) => v.active && v.avail > 0 && v.avail <= v.low_stock_alert).length;
  const zero = all.filter((v: any) => v.active && v.avail <= 0).length;
  const list = all.filter((v: any) => (sp.f === "baixo" ? v.active && v.avail > 0 && v.avail <= v.low_stock_alert : sp.f === "zero" ? v.active && v.avail <= 0 : true));
  return (
    <>
      <p className="mono">Catálogo</p>
      <h1>Estoque</h1>
      <Flash ok={sp.ok} erro={sp.erro} map={ERROS} okText="Movimentação registrada." />
      <div className="cards">
        <div className="card"><span className="mono">Variantes</span><b>{all.length}</b></div>
        <div className="card"><span className="mono">Estoque baixo</span><b>{low}</b><small><Link href="?f=baixo">ver</Link></small></div>
        <div className="card"><span className="mono">Sem estoque</span><b>{zero}</b><small><Link href="?f=zero">ver</Link></small></div>
      </div>

      <h2>Registrar movimentação</h2>
      <form action={moveStock} className="row">
        <label style={{ flex: "2 1 280px" }}><span className="mono">Variante</span>
          <select name="variant_id" required defaultValue="">
            <option value="" disabled>Escolha...</option>
            {all.filter((v: any) => v.active).map((v: any) => <option key={v.id} value={v.id}>{v.products?.name} · {v.size} · {v.color} ({v.sku})</option>)}
          </select>
        </label>
        <label style={{ flex: "0 0 150px" }}><span className="mono">Tipo</span>
          <select name="kind" defaultValue="entry"><option value="entry">Entrada</option><option value="exit">Saída</option><option value="adjustment">Ajuste (novo saldo)</option></select>
        </label>
        <label style={{ flex: "0 0 120px" }}><span className="mono">Quantidade</span><input name="qty" type="number" min={0} required /></label>
        <label style={{ flex: "2 1 220px" }}><span className="mono">Motivo</span><input name="reason" maxLength={200} placeholder="ex.: chegada de lote, perda, contagem" /></label>
        <button className="btn" type="submit">Registrar</button>
      </form>
      <p><small>Entrada soma, saída subtrai do disponível e ajuste define o novo saldo total. Cadastre variantes na página de cada produto.</small></p>

      <h2 style={{ marginTop: 32 }}>Saldos {sp.f === "baixo" ? "(estoque baixo)" : sp.f === "zero" ? "(sem estoque)" : ""}</h2>
      {sp.f && <p><Link href="/admin/estoque">Ver todos</Link></p>}
      <table>
        <thead><tr><th>Produto</th><th>Tam.</th><th>Cor</th><th>SKU</th><th>Em estoque</th><th>Reservado</th><th>Disponível</th></tr></thead>
        <tbody>
          {list.map((v: any) => (
            <tr key={v.id}>
              <td>{v.products?.name}{!v.active && <small> (inativa)</small>}</td><td>{v.size}</td><td>{v.color}</td><td>{v.sku}</td>
              <td>{v.stock_on_hand}</td><td>{v.stock_reserved}</td><td>{v.avail}</td>
            </tr>
          ))}
          {list.length === 0 && <tr><td colSpan={7}>Nada por aqui.</td></tr>}
        </tbody>
      </table>

      <h2 style={{ marginTop: 32 }}>Últimas movimentações</h2>
      <table>
        <thead><tr><th>Quando</th><th>Tipo</th><th>SKU</th><th>Quantidade</th><th>Motivo</th></tr></thead>
        <tbody>
          {(mv ?? []).map((m: any, i: number) => (
            <tr key={i}>
              <td>{new Date(m.created_at).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}</td>
              <td>{KIND[m.kind] ?? m.kind}</td><td>{m.product_variants?.sku}</td>
              <td>{m.quantity > 0 ? `+${m.quantity}` : m.quantity}</td><td>{m.reason ?? ""}</td>
            </tr>
          ))}
          {(mv ?? []).length === 0 && <tr><td colSpan={5}>Nenhuma movimentação ainda.</td></tr>}
        </tbody>
      </table>
    </>
  );
}
