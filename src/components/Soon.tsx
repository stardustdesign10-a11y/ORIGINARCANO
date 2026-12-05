export default function Soon({ title, phase, items }: { title: string; phase: 2 | 3; items?: string[] }) {
  return (
    <div className="soon">
      <p className="mono">Fase {phase}</p>
      <h1>{title}</h1>
      <p>Este módulo será construído na Fase {phase}. As tabelas dele já existem no banco de dados.</p>
      {items && (
        <ul>
          {items.map((i) => (
            <li key={i}>{i}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
