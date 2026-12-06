import { requireStaff } from "@/lib/auth";
import { adminClient } from "@/lib/supabase/admin";
import { unsubscribeSubscriber } from "./actions";

const PAGE = 50;

export default async function Leads({ searchParams }: { searchParams: Promise<{ q?: string; page?: string; erro?: string }> }) {
  await requireStaff(["marketing"]);
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const q = (sp.q ?? "").replace(/[%,()]/g, "").trim().slice(0, 80);

  let query = adminClient()
    .from("subscribers")
    .select("email,source,consent_at,unsubscribed_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE, page * PAGE - 1);
  if (q) query = query.ilike("email", `%${q}%`);
  const { data, count } = await query;
  const total = count ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE));

  return (
    <>
      <p className="mono">Pré-lançamento</p>
      <h1>Lista de espera</h1>
      {sp.erro && <p className="msg">{sp.erro === "email" ? "E-mail inválido." : "Não foi possível atualizar o consentimento."}</p>}
      <form className="row" method="get">
        <label><span className="mono">Buscar por e-mail</span><input name="q" defaultValue={q} /></label>
        <button className="btn" type="submit">Buscar</button>
        <a className="btn o" href="/admin/leads/export">Exportar CSV</a>
      </form>
      <p><small>{total} {total === 1 ? "inscrito" : "inscritos"}</small></p>
      <table>
        <thead><tr><th>E-mail</th><th>Origem</th><th>Consentimento</th><th>Status</th><th></th></tr></thead>
        <tbody>
          {(data ?? []).map((r) => (
            <tr key={r.email}>
              <td>{r.email}</td>
              <td>{r.source}</td>
              <td>{new Date(r.consent_at).toLocaleString("pt-BR")}</td>
              <td>{r.unsubscribed_at ? "Saiu da lista" : "Ativo"}</td>
              <td>{!r.unsubscribed_at && <form action={unsubscribeSubscriber}><input type="hidden" name="email" value={r.email} /><button className="btn o" type="submit">Cancelar avisos</button></form>}</td>
            </tr>
          ))}
          {(data ?? []).length === 0 && <tr><td colSpan={5}>Nenhum inscrito ainda.</td></tr>}
        </tbody>
      </table>
      <div className="row" style={{ marginTop: 18 }}>
        {page > 1 && <a className="btn o" href={`?q=${encodeURIComponent(q)}&page=${page - 1}`}>← Anterior</a>}
        <span className="mono">Página {page} de {pages}</span>
        {page < pages && <a className="btn o" href={`?q=${encodeURIComponent(q)}&page=${page + 1}`}>Próxima →</a>}
      </div>
    </>
  );
}
