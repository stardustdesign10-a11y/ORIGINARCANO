import { requireStaff } from "@/lib/auth";
import { CONTENT_FIELDS, getContent } from "@/lib/content";
import { saveContent } from "./actions";

export default async function Conteudo({ searchParams }: { searchParams: Promise<{ ok?: string; erro?: string }> }) {
  await requireStaff(["marketing"]);
  const sp = await searchParams;
  const values = await getContent();
  const bad = CONTENT_FIELDS.find((f) => f.key === sp.erro);
  return (
    <>
      <p className="mono">Marketing</p>
      <h1>Conteúdo do site</h1>
      <p>Altere os textos e links da página inicial sem mexer no código. A página pública atualiza em até 1 minuto.</p>
      {sp.ok && <p className="msg">Conteúdo salvo.</p>}
      {sp.erro && <p className="msg">{bad ? `Valor inválido em "${bad.label}".` : "Não foi possível salvar."}</p>}
      <form action={saveContent} style={{ maxWidth: 560 }}>
        {CONTENT_FIELDS.map((f) => (
          <label key={f.key}>
            <span className="mono">{f.label}</span>
            <input name={f.key} defaultValue={values[f.key] ?? ""} maxLength={f.max} type={f.kind === "email" ? "email" : "text"} />
            <small>{f.hint}</small>
          </label>
        ))}
        <button className="btn" type="submit">Salvar</button>
      </form>
    </>
  );
}
