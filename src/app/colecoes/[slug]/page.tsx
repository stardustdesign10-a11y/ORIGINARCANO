import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PublicHeader from "@/components/PublicHeader";
import ProductCard from "@/components/ProductCard";
import { getCollection, listProducts } from "@/lib/catalog";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = await getCollection(slug);
  return c ? { title: c.name, description: c.description ?? undefined } : { title: "Coleção" };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = await getCollection(slug);
  if (!c) notFound();
  const products = await listProducts({ collectionId: c.id });
  return (
    <>
      <PublicHeader />
      <main className="shop">
        <p className="mono"><a href="/colecoes">← Coleções</a></p>
        <h1>{c.name}</h1>
        {c.description && <p>{c.description}</p>}
        {products.length === 0 ? (
          <p>Nenhuma peça publicada nesta coleção ainda.</p>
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
