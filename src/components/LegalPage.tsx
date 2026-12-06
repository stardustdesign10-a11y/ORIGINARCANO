export default function LegalPage({ title, sections }: { title: string; sections: { h: string; p: string[] }[] }) {
  return (
    <article className="legal">
      <p className="mono"><a href="/">← ARCANO</a></p>
      <h1>{title}</h1>
      <p className="draft mono">Informações para o pré-lançamento. Confirme a identificação da pessoa responsável e revise o texto com assessoria jurídica antes de divulgar.</p>
      {sections.map((s) => (
        <section key={s.h}>
          <h2>{s.h}</h2>
          {s.p.map((t, i) => (
            <p key={i}>{t}</p>
          ))}
        </section>
      ))}
    </article>
  );
}
