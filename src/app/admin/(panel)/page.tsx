import { requireStaff } from "@/lib/auth";
import { adminClient } from "@/lib/supabase/admin";

async function count(table: string, since?: string) {
  let q = adminClient().from(table).select("*", { count: "exact", head: true });
  if (since) q = q.gte("created_at", since);
  const { count: n } = await q;
  return n ?? 0;
}

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  await requireStaff(["operations", "finance", "marketing"]);
  const sp = await searchParams;
  const week = new Date(Date.now() - 7 * 864e5).toISOString();
  const [subs, subsWeek, products, orders, customers] = await Promise.all([
    count("subscribers"),
    count("subscribers", week),
    count("products"),
    count("orders"),
    count("profiles"),
  ]);
  const cards: [string, number, string][] = [
    ["Inscritos na lista", subs, "pessoas esperando o lançamento"],
    ["Novos em 7 dias", subsWeek, "inscrições recentes"],
    ["Produtos cadastrados", products, "Fase 2"],
    ["Pedidos", orders, "Fase 2"],
    ["Clientes", customers, "Fase 2"],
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
      <p><small>Os números vêm do banco de dados. Faturamento, ticket médio e gráficos de vendas aparecem quando os pedidos começarem (Fase 3).</small></p>
    </>
  );
}
