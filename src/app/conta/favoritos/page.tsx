import type { Metadata } from "next";
import PublicHeader from "@/components/PublicHeader";
import ProductCard from "@/components/ProductCard";
import { requireCustomer } from "@/lib/account";

export const metadata: Metadata = { title: "Meus favoritos", robots: { index: false } };

export default async function Page() {
  const { sb, user } = await requireCustomer("/conta/favoritos");
  const { data } = await sb
    .from("favorites")
    .select(
      "product:products(id,name,slug,status,active,price_cents,promo_price_cents,images:product_images(url,alt,position),variants:product_variants(stock_on_hand,stock_reserved))"
    )
    .eq("user_id", user.id);
  const products = (data ?? [])
    .map((r: any) => (Array.isArray(r.product) ? r.product[0] : r.product))
    .filter((p: any) => p && p.status === "published" && p.active);
  return (
    <>
      <PublicHeader />
      <main className="shop">
        <p className="mono"><a href="/conta">← Minha conta</a></p>
        <h1>Meus favoritos</h1>
        {products.length === 0 ? (
          <p>Você ainda não favoritou nenhuma peça. <a href="/loja">Ver as peças</a>.</p>
        ) : (
          <div className="grid">
            {products.map((p: any) => (
              <ProductCard key={p.id} p={p} />
            ))}
          </div>
        )}
      </main>
    </>
  );
}
