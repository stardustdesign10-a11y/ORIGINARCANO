import { requireStaff } from "@/lib/auth";
import { adminClient } from "@/lib/supabase/admin";
import Flash from "@/components/Flash";
import { addCategory, updateCategory, deleteCategory } from "./actions";

const ERROS = { dados: "Confira o nome e a posição.", duplicada: "Já existe uma categoria com esse nome.", "em-uso": "Esta categoria tem produtos. Desative-a em vez de excluir." };

export default async function Categorias({ searchParams }: { searchParams: Promise<{ ok?: string; erro?: string }> }) {
  await requireStaff(["operations"]);
  const sp = await searchParams;
  const { data } = await adminClient().from("categories").select("id,name,slug,position,active").order("position");
  return (
    <>
      <p className="mono">Catálogo</p>
      <h1>Categorias</h1>
      <Flash ok={sp.ok} erro={sp.erro} map={ERROS} />
      <form action={addCategory} className="row">
        <label><span className="mono">Nova categoria</span><input name="name" required maxLength={60} /></label>
        <label style={{ flex: "0 0 120px" }}><span className="mono">Posição</span><input name="position" type="number" min={0} defaultValue={0} /></label>
        <button className="btn" type="submit">Adicionar</button>
      </form>
      <table>
        <thead><tr><th>Nome</th><th>Posição</th><th>Ativa</th><th></th></tr></thead>
        <tbody>
          {(data ?? []).map((c) => (
            <tr key={c.id}>
              <td colSpan={3}>
                <form action={updateCategory} className="row" style={{ margin: 0 }}>
                  <input type="hidden" name="id" value={c.id} />
                  <label><input name="name" defaultValue={c.name} maxLength={60} required /></label>
                  <label style={{ flex: "0 0 100px" }}><input name="position" type="number" min={0} defaultValue={c.position} /></label>
                  <label style={{ flex: "0 0 60px" }}><input name="active" type="checkbox" defaultChecked={c.active} style={{ width: "auto" }} /></label>
                  <button className="btn o" type="submit">Salvar</button>
                </form>
              </td>
              <td>
                <form action={deleteCategory}><input type="hidden" name="id" value={c.id} /><button className="btn o" type="submit">Excluir</button></form>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
