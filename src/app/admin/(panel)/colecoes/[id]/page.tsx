import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { adminClient } from "@/lib/supabase/admin";
import Flash from "@/components/Flash";
import { isoToBrtInput } from "@/lib/format";
import { saveCollection, deleteCollection } from "../actions";

const ERROS = {
  dados: "Confira os campos.", capa: "O link da capa precisa começar com https://.", data: "Informe a data para agendar.",
  duplicada: "Já existe uma coleção com esse nome ou endereço.",
};

export default async function Colecao({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; erro?: string }> }) {
  await requireStaff(["marketing", "operations"]);
  const { id } = await params;
  const sp = await searchParams;
  const isNew = id === "novo";
  let c: any = {};
  let prods: any[] = [];
  if (!isNew) {
    const a = adminClient();
    const r = await a.from("collections").select("*").eq("id", id).maybeSingle();
    if (!r.data) notFound();
    c = r.data;
    const pr = await a.from("products").select("id,name,code,status").eq("collection_id", id).order("name");
    prods = pr.data ?? [];
  }
  return (
    <>
      <p className="mono"><Link href="/admin/colecoes">← Coleções</Link></p>
      <h1>{isNew ? "Nova coleção" : c.name}</h1>
      <Flash ok={sp.ok} erro={sp.erro} map={ERROS} />
      <form action={saveCollection} style={{ maxWidth: 560 }}>
        <input type="hidden" name="id" value={isNew ? "" : id} />
        <label><span className="mono">Nome</span><input name="name" defaultValue={c.name ?? ""} required maxLength={80} /></label>
        <label><span className="mono">Endereço (opcional)</span><input name="slug" defaultValue={c.slug ?? ""} maxLength={80} /><small>Gerado a partir do nome se ficar vazio.</small></label>
        <label><span className="mono">Descrição</span><input name="description" defaultValue={c.description ?? ""} maxLength={2000} /></label>
        <label><span className="mono">Link da imagem de capa (https)</span><input name="cover_url" defaultValue={c.cover_url ?? ""} maxLength={500} /></label>
        <label>
          <span className="mono">Status</span>
          <select name="status" defaultValue={c.status ?? "draft"}>
            <option value="draft">Rascunho</option><option value="scheduled">Agendada</option>
            <option value="published">Publicada</option><option value="archived">Arquivada</option>
          </select>
        </label>
        <label><span className="mono">Data e hora do lançamento (horário de Brasília)</span><input name="launch_at" type="datetime-local" defaultValue={isoToBrtInput(c.launch_at)} /><small>Usada quando o status é Agendada: a coleção aparece na loja a partir desse momento.</small></label>
        <button className="btn" type="submit">Salvar</button>
      </form>
      {!isNew && (
        <>
          <h2 style={{ marginTop: 32 }}>Produtos nesta coleção</h2>
          <p><small>Para incluir um produto, escolha esta coleção no cadastro dele.</small></p>
          <table>
            <thead><tr><th>Código</th><th>Nome</th><th>Status</th></tr></thead>
            <tbody>
              {prods.map((p) => <tr key={p.id}><td>{p.code}</td><td><Link href={`/admin/produtos/${p.id}`}>{p.name}</Link></td><td>{p.status}</td></tr>)}
              {prods.length === 0 && <tr><td colSpan={3}>Nenhum produto vinculado.</td></tr>}
            </tbody>
          </table>
          <form action={deleteCollection} style={{ marginTop: 24 }}>
            <input type="hidden" name="id" value={id} />
            <button className="btn o" type="submit">Excluir coleção</button> <small>Os produtos não são apagados, só desvinculados.</small>
          </form>
        </>
      )}
    </>
  );
}
