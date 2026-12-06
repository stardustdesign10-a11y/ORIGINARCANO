import type { Metadata } from "next";
import PublicHeader from "@/components/PublicHeader";
import ProductCard from "@/components/ProductCard";
import { listCategories, listProducts } from "@/lib/catalog";

export const metadata: Metadata = { title: "Peças" };

export default async function Page({ searchParams }: { searchParams: Promise<{ categoria?: string }> }) {
  const sp = await searchParams;
  const cats = await listCategories();
  const cat = cats.find((c) => c.slug === sp.categoria);
  const products = await listProducts({ categoryId: cat?.id });
  return (
    <>
      <PublicHeader />
      <main className="shop">
        <p className="mono">ARCANO</p>
        <h1>Peças</h1>
        {cats.length > 0 && (
          <nav className="filters mono" aria-label="Categorias">
            <a href="/loja" aria-current={!cat ? "true" : undefined}>Todas</a>
            {cats.map((c) => (
              <a key={c.id} href={`/loja?categoria=${c.slug}`} aria-current={cat?.id === c.id ? "true" : undefined}>
                {c.name}
              </a>
            ))}
          </nav>
        )}
        {products.length === 0 ? (
          <p>As peças serão reveladas no lançamento.</p>
        ) : (
          <div className="grid">
            {products.map((p) => (
              <ProductCard key={p.id} p={p} />
            ))}
          </div>
        )}
      </main>
    </>
  );
}
