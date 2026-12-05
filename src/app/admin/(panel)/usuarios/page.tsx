import { requireStaff } from "@/lib/auth";
import { adminClient } from "@/lib/supabase/admin";
import { addRole, removeRole } from "./actions";

const LABEL: Record<string, string> = { owner: "Administrador principal", operations: "Operacional", finance: "Financeiro", marketing: "Marketing" };
const ERROS: Record<string, string> = { dados: "Dados inválidos.", convite: "Não foi possível enviar o convite.", "ultimo-owner": "Não é possível remover o último administrador principal." };

export default async function Usuarios({ searchParams }: { searchParams: Promise<{ ok?: string; erro?: string }> }) {
  await requireStaff([]);
  const sp = await searchParams;
  const a = adminClient();
  const [{ data: roles }, { data: users }] = await Promise.all([
    a.from("staff_roles").select("user_id,role"),
    a.auth.admin.listUsers({ page: 1, perPage: 1000 }),
  ]);
  const email = (id: string) => users?.users.find((u) => u.id === id)?.email ?? id;
  return (
    <>
      <p className="mono">Administrador principal</p>
      <h1>Usuários e permissões</h1>
      {sp.ok && <p className="msg">Alteração salva.</p>}
      {sp.erro && <p className="msg">{ERROS[sp.erro] ?? "Não foi possível concluir."}</p>}
      <form action={addRole} className="row">
        <label><span className="mono">E-mail</span><input name="email" type="email" required /></label>
        <label>
          <span className="mono">Papel</span>
          <select name="role">{Object.entries(LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        </label>
        <button className="btn" type="submit">Adicionar</button>
      </form>
      <p><small>Se a pessoa ainda não tem conta, enviamos um convite por e-mail.</small></p>
      <table>
        <thead><tr><th>Pessoa</th><th>Papel</th><th></th></tr></thead>
        <tbody>
          {(roles ?? []).map((r) => (
            <tr key={`${r.user_id}-${r.role}`}>
              <td>{email(r.user_id)}</td>
              <td>{LABEL[r.role] ?? r.role}</td>
              <td>
                <form action={removeRole}>
                  <input type="hidden" name="user_id" value={r.user_id} />
                  <input type="hidden" name="role" value={r.role} />
                  <button className="btn o" type="submit">Remover</button>
                </form>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
