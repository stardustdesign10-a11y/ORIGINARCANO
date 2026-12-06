import type { Metadata } from "next";
import PublicHeader from "@/components/PublicHeader";
import { listCollections } from "@/lib/catalog";

export const metadata: Metadata = { title: "Coleções" };

export default async function Page() {
  const cols = await listCollections();
  return (
    <>
      <PublicHeader />
      <main className="shop">
        <p className="mono">ARCANO</p>
        <h1>Coleções</h1>
        {cols.length === 0 ? (
          <p>As coleções serão reveladas no lançamento.</p>
        ) : (
          <div className="grid">
            {cols.map((c) => (
              <a className="pc" key={c.id} href={`/colecoes/${c.slug}`}>
                <div className="ph">{c.cover_url && <img src={c.cover_url} alt={c.name} loading="lazy" />}</div>
                <span className="pn">{c.name}</span>
                {c.description && <small>{c.description}</small>}
              </a>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
