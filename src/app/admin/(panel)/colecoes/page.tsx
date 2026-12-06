import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { adminClient } from "@/lib/supabase/admin";
import Flash from "@/components/Flash";

const STATUS: Record<string, string> = { draft: "Rascunho", scheduled: "Agendada", published: "Publicada", archived: "Arquivada" };

export default async function Colecoes({ searchParams }: { searchParams: Promise<{ ok?: string; erro?: string }> }) {
  await requireStaff(["marketing", "operations"]);
  const sp = await searchParams;
  const { data } = await adminClient().from("collections").select("id,name,status,launch_at,products(id)").order("created_at", { ascending: false });
  return (
    <>
      <p className="mono">Catálogo</p>
      <h1>Coleções</h1>
      <Flash ok={sp.ok} erro={sp.erro} />
      <p><Link className="btn" href="/admin/colecoes/novo">Nova coleção</Link></p>
      <table>
        <thead><tr><th>Nome</th><th>Status</th><th>Lançamento</th><th>Produtos</th></tr></thead>
        <tbody>
          {(data ?? []).map((c) => (
            <tr key={c.id}>
              <td><Link href={`/admin/colecoes/${c.id}`}>{c.name}</Link></td>
              <td>{STATUS[c.status] ?? c.status}</td>
              <td>{c.launch_at ? new Date(c.launch_at).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" }) : "-"}</td>
              <td>{(c.products ?? []).length}</td>
            </tr>
          ))}
          {(data ?? []).length === 0 && <tr><td colSpan={4}>Nenhuma coleção criada ainda.</td></tr>}
        </tbody>
      </table>
    </>
  );
}
