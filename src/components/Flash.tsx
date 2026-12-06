export default function Flash({ ok, erro, map, okText }: { ok?: string; erro?: string; map?: Record<string, string>; okText?: string }) {
  return (
    <>
      {ok && <p className="msg">{okText ?? "Salvo."}</p>}
      {erro && <p className="msg">{map?.[erro] ?? "Não foi possível concluir. Confira os dados."}</p>}
    </>
  );
}
