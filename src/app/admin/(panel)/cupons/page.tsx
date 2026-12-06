import { requireStaff } from "@/lib/auth";
import { adminClient } from "@/lib/supabase/admin";
import Flash from "@/components/Flash";
import { centsToInput, formatBRL, isoToBrtInput } from "@/lib/format";
import { saveCoupon, deleteCoupon } from "./actions";

const ERROS: Record<string, string> = {
  dados: "Confira os campos: código (3 a 30 letras, números, - ou _), valor, datas e limite.",
  duplicado: "Já existe um cupom com esse código.",
  "em-uso": "Este cupom já foi usado em pedidos. Desative-o em vez de excluir.",
  produto: "Cupom salvo, mas nenhum dos códigos de produto informados foi encontrado.",
};

function Fields({ c, cols, scopeProducts, scopeCols }: { c?: any; cols: { id: string; name: string }[]; scopeProducts: string; scopeCols: string[] }) {
  return (
    <>
      <div className="row">
        <label><span className="mono">Código</span><input name="code" defaultValue={c?.code ?? ""} required maxLength={30} /></label>
        <label><span className="mono">Tipo</span>
          <select name="kind" defaultValue={c?.kind ?? "percent"}><option value="percent">Percentual (%)</option><option value="fixed">Valor fixo (R$)</option></select>
        </label>
        <label><span className="mono">Valor (% ou R$)</span><input name="value" defaultValue={c ? (c.kind === "percent" ? c.value : centsToInput(c.value)) : ""} required /></label>
      </div>
      <div className="row">
        <label><span className="mono">Pedido mínimo (R$)</span><input name="min_order" defaultValue={c && c.min_order_cents ? centsToInput(c.min_order_cents) : ""} /></label>
        <label><span className="mono">Limite de usos</span><input name="max_uses" type="number" min={1} defaultValue={c?.max_uses ?? ""} /></label>
        <label><span className="mono">Início (Brasília)</span><input name="starts_at" type="datetime-local" defaultValue={isoToBrtInput(c?.starts_at)} /></label>
        <label><span className="mono">Fim (Brasília)</span><input name="ends_at" type="datetime-local" defaultValue={isoToBrtInput(c?.ends_at)} /></label>
      </div>
      <label><span className="mono">Só para estes produtos (códigos separados por vírgula; vazio = todos)</span><input name="products" defaultValue={scopeProducts} /></label>
      <label><span className="mono">Só para estas coleções (vazio = todas)</span>
        <select name="collections" multiple defaultValue={scopeCols} size={Math.min(4, Math.max(2, cols.length))}>
          {cols.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}
        </select>
      </label>
      <label><input type="checkbox" name="active" defaultChecked={c ? c.active : true} style={{ width: "auto" }} /> Ativo</label>
    </>
  );
}

export default async function Cupons({ searchParams }: { searchParams: Promise<{ ok?: string; erro?: string }> }) {
  await requireStaff(["marketing"]);
  const sp = await searchParams;
  const sb = adminClient();
  const [{ data: coupons }, { data: cols }, { data: scopes }] = await Promise.all([
    sb.from("coupons").select("*").order("code"),
    sb.from("collections").select("id,name").order("name"),
    sb.from("coupon_scopes").select("coupon_id,product_id,collection_id,products(code)"),
  ]);
  const scopeOf = (id: string) => {
    const mine = (scopes ?? []).filter((s: any) => s.coupon_id === id);
    return {
      products: mine.map((s: any) => (Array.isArray(s.products) ? s.products[0]?.code : s.products?.code)).filter(Boolean).join(", "),
      cols: mine.map((s: any) => s.collection_id).filter(Boolean) as string[],
    };
  };
  return (
    <>
      <p className="mono">Marketing</p>
      <h1>Cupons</h1>
      <Flash ok={sp.ok} erro={sp.erro} map={ERROS} />
      <section className="acct">
        <h2>Novo cupom</h2>
        <form action={saveCoupon}>
          <Fields cols={cols ?? []} scopeProducts="" scopeCols={[]} />
          <button className="btn" type="submit">Criar cupom</button>
        </form>
      </section>
      <h2>Cupons cadastrados</h2>
      {(coupons ?? []).length === 0 && <p>Nenhum cupom ainda.</p>}
      {(coupons ?? []).map((c: any) => {
        const sc = scopeOf(c.id);
        return (
          <details key={c.id} className="acct">
            <summary className="mono">
              {c.code} · {c.kind === "percent" ? `${c.value}%` : formatBRL(c.value)} · {c.used_count}{c.max_uses ? `/${c.max_uses}` : ""} usos{c.active ? "" : " · inativo"}
            </summary>
            <form action={saveCoupon}>
              <input type="hidden" name="id" value={c.id} />
              <Fields c={c} cols={cols ?? []} scopeProducts={sc.products} scopeCols={sc.cols} />
              <button className="btn" type="submit">Salvar</button>
            </form>
            <form action={deleteCoupon}><input type="hidden" name="id" value={c.id} /><button className="btn o" type="submit">Excluir</button></form>
          </details>
        );
      })}
    </>
  );
}
