import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { adminClient } from "@/lib/supabase/admin";
import Flash from "@/components/Flash";
import { formatBRL } from "@/lib/format";
import { bulkProducts } from "./actions";

const STATUS: Record<string, string> = { draft: "Rascunho", published: "Publicado", archived: "Arquivado" };

export default async function Produtos({
  searchParams,
}: { searchParams: Promise<{ q?: string; status?: string; categoria?: string; ok?: string; erro?: string; feitos?: string; pulados?: string }> }) {
  await requireStaff(["operations"]);
  const sp = await searchParams;
  const a = adminClient();
  const q = (sp.q ?? "").replace(/[%,()]/g, "").trim().slice(0, 80);

  let query = a.from("products")
    .select("id,code,name,status,active,price_cents,promo_price_cents,categories(name),product_variants(stock_on_hand,stock_reserved)")
    .order("created_at", { ascending: false }).limit(300);
  if (q) query = query.or(`name.ilike.%${q}%,code.ilike.%${q}%`);
  if (sp.status && STATUS[sp.status]) query = query.eq("status", sp.status);
  if (sp.categoria && /^[0-9a-f-]{36}$/.test(sp.categoria)) query = query.eq("category_id", sp.categoria);
  const [{ data }, { data: cats }] = await Promise.all([query, a.from("categories").select("id,name").order("position")]);

  const info = sp.feitos != null ? `${sp.feitos} concluído(s), ${sp.pulados ?? 0} não puderam ser alterados (publicar exige foto e variante; excluir não vale para produtos com histórico: arquive).` : undefined;
  return (
    <>
      <p className="mono">Catálogo</p>
      <h1>Produtos</h1>
      <Flash ok={sp.ok} erro={sp.erro} okText={info} map={{ selecao: "Selecione ao menos um produto e uma ação." }} />
      <form className="row" method="get">
        <label><span className="mono">Buscar</span><input name="q" defaultValue={q} placeholder="nome ou código" /></label>
        <label style={{ flex: "0 0 170px" }}><span className="mono">Status</span>
          <select name="status" defaultValue={sp.status ?? ""}><option value="">Todos</option>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        </label>
        <label style={{ flex: "0 0 200px" }}><span className="mono">Categoria</span>
          <select name="categoria" defaultValue={sp.categoria ?? ""}><option value="">Todas</option>{(cats ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        </label>
        <button className="btn o" type="submit">Filtrar</button>
        <Link className="btn" href="/admin/produtos/novo">Novo produto</Link>
      </form>
      <form action={bulkProducts}>
        <table>
          <thead><tr><th></th><th>Código</th><th>Nome</th><th>Categoria</th><th>Status</th><th>Preço</th><th>Estoque</th></tr></thead>
          <tbody>
            {(data ?? []).map((p) => {
              const vs = p.product_variants ?? [];
              const avail = vs.reduce((s: number, v: any) => s + (v.stock_on_hand - v.stock_reserved), 0);
              return (
                <tr key={p.id}>
                  <td><input type="checkbox" name="ids" value={p.id} style={{ width: "auto" }} aria-label={`Selecionar ${p.name}`} /></td>
                  <td>{p.code}</td>
                  <td><Link href={`/admin/produtos/${p.id}`}>{p.name}</Link>{!p.active && <small> (inativo)</small>}</td>
                  <td>{(p.categories as any)?.name ?? "-"}</td>
                  <td>{STATUS[p.status] ?? p.status}</td>
                  <td>{p.promo_price_cents != null ? `${formatBRL(p.promo_price_cents)} (de ${formatBRL(p.price_cents)})` : formatBRL(p.price_cents)}</td>
                  <td>{vs.length ? avail : "sem variantes"}</td>
                </tr>
              );
            })}
            {(data ?? []).length === 0 && <tr><td colSpan={7}>Nenhum produto cadastrado ainda. Clique em "Novo produto".</td></tr>}
          </tbody>
        </table>
        <div className="row" style={{ marginTop: 16 }}>
          <label style={{ flex: "0 0 260px" }}><span className="mono">Ação nos selecionados</span>
            <select name="action" defaultValue="publish">
              <option value="publish">Publicar na loja</option><option value="unpublish">Voltar para rascunho</option>
              <option value="archive">Arquivar</option><option value="activate">Ativar</option>
              <option value="deactivate">Desativar</option><option value="delete">Excluir</option>
            </select>
          </label>
          <button className="btn o" type="submit">Aplicar</button>
        </div>
      </form>
    </>
  );
}
