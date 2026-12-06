import { requireStaff } from "@/lib/auth";
import { adminClient } from "@/lib/supabase/admin";

async function count(table: string, since?: string, filter?: (q: any) => any) {
  let q: any = adminClient().from(table).select("*", { count: "exact", head: true });
  if (since) q = q.gte("created_at", since);
  if (filter) q = filter(q);
  const { count: n } = await q;
  return (n ?? 0) as number;
}

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  await requireStaff(["operations", "finance", "marketing"]);
  const sp = await searchParams;
  const week = new Date(Date.now() - 7 * 864e5).toISOString();
  const [subs, subsWeek, products, published, orders, customers, vs] = await Promise.all([
    count("subscribers"),
    count("subscribers", week),
    count("products"),
    count("products", undefined, (q) => q.eq("status", "published")),
    count("orders"),
    count("profiles"),
    adminClient().from("product_variants").select("stock_on_hand,stock_reserved,low_stock_alert").eq("active", true).limit(5000),
  ]);
  const avail = (vs.data ?? []).map((v: any) => ({ a: v.stock_on_hand - v.stock_reserved, t: v.low_stock_alert }));
  const low = avail.filter((v) => v.a > 0 && v.a <= v.t).length;
  const zero = avail.filter((v) => v.a <= 0).length;
  const cards: [string, number, string][] = [
    ["Inscritos na lista", subs, "pessoas esperando o lançamento"],
    ["Novos em 7 dias", subsWeek, "inscrições recentes"],
    ["Produtos cadastrados", products, `${published} publicados`],
    ["Estoque baixo", low, "variantes abaixo do alerta"],
    ["Sem estoque", zero, "variantes ativas zeradas"],
    ["Pedidos", orders, "a partir da abertura da loja"],
    ["Clientes", customers, "contas de compradores"],
  ];
  return (
    <>
      <p className="mono">Visão geral</p>
      <h1>Dashboard</h1>
      {sp.erro === "permissao" && <p className="msg">Você não tem permissão para acessar essa área.</p>}
      <div className="cards">
        {cards.map(([t, n, s]) => (
          <div className="card" key={t}>
            <span className="mono">{t}</span>
            <b>{n}</b>
            <small>{s}</small>
          </div>
        ))}
      </div>
      <p><small>Os números vêm do banco de dados. Faturamento, ticket médio e gráficos de vendas aparecem quando os pedidos começarem.</small></p>
    </>
  );
}
