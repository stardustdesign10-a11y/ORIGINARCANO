import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PublicHeader from "@/components/PublicHeader";
import Flash from "@/components/Flash";
import { available, getProduct, sortImages } from "@/lib/catalog";
import { MAX_QTY } from "@/lib/cart";
import { formatBRL } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { addToCart } from "../../carrinho/actions";
import { toggleFavorite } from "../../conta/actions";

const ERROS: Record<string, string> = {
  variante: "Escolha um tamanho e cor disponíveis.",
  estoque: "Não temos mais unidades dessa opção.",
  limite: "Seu carrinho chegou ao limite de itens.",
};

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProduct(slug);
  if (!p) return { title: "Produto" };
  const img = sortImages(p.images)[0];
  return {
    title: p.name,
    description: p.description ? String(p.description).slice(0, 160) : undefined,
    openGraph: img ? { images: [img.url] } : undefined,
  };
}

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ erro?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const p = await getProduct(slug);
  if (!p) notFound();

  const images = sortImages(p.images);
  const variants = ((p.variants ?? []) as any[])
    .filter((v) => v.active)
    .sort((a, b) => String(a.size).localeCompare(String(b.size), "pt-BR") || String(a.color).localeCompare(String(b.color), "pt-BR"));
  const anyAvailable = variants.some((v) => available(v) > 0);
  const guide = p.size_guide?.text as string | undefined;
  const category = Array.isArray(p.category) ? p.category[0] : p.category;

  const sb = await createClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  let fav = false;
  if (user) {
    const { data } = await sb.from("favorites").select("product_id").eq("user_id", user.id).eq("product_id", p.id).maybeSingle();
    fav = !!data;
  }

  return (
    <>
      <PublicHeader />
      <main className="shop prod">
        <div className="gallery">
          {images.length === 0 && <div className="ph" />}
          {images.map((im) => (
            <img key={im.url} src={im.url} alt={im.alt ?? p.name} loading="lazy" />
          ))}
        </div>
        <div className="info">
          {category && (
            <p className="mono"><a href={`/loja?categoria=${category.slug}`}>{category.name}</a></p>
          )}
          <h1>{p.name}</h1>
          <p className="price mono">
            {p.promo_price_cents != null ? (
              <>
                <s>{formatBRL(p.price_cents)}</s> {formatBRL(p.promo_price_cents)}
              </>
            ) : (
              formatBRL(p.price_cents)
            )}
          </p>
          {p.description && <p style={{ whiteSpace: "pre-line" }}>{p.description}</p>}

          <Flash erro={sp.erro} map={ERROS} />

          {anyAvailable ? (
            <form action={addToCart}>
              <input type="hidden" name="slug" value={p.slug} />
              <fieldset className="opts">
                <legend className="mono">Tamanho e cor</legend>
                {variants.map((v) => {
                  const n = available(v);
                  return (
                    <label key={v.id} className={n === 0 ? "off" : undefined}>
                      <input type="radio" name="variant" value={v.id} required disabled={n === 0} style={{ width: "auto" }} />{" "}
                      {v.size} · {v.color}
                      {n === 0 ? " (esgotado)" : n <= 3 ? ` (últimas ${n})` : ""}
                    </label>
                  );
                })}
              </fieldset>
              <label style={{ maxWidth: 120 }}>
                <span className="mono">Quantidade</span>
                <input name="qty" type="number" min={1} max={MAX_QTY} defaultValue={1} />
              </label>
              <button className="btn" type="submit">Adicionar ao carrinho</button>
            </form>
          ) : (
            <p className="msg">Esgotado no momento.</p>
          )}

          {user ? (
            <form action={toggleFavorite} style={{ marginTop: 12 }}>
              <input type="hidden" name="slug" value={p.slug} />
              <input type="hidden" name="product" value={p.id} />
              <button className="btn o" type="submit">{fav ? "♥ Nos favoritos (remover)" : "♡ Favoritar"}</button>
            </form>
          ) : (
            <p style={{ marginTop: 12 }}><a href={`/entrar?next=/produto/${p.slug}`}>♡ Entrar para favoritar</a></p>
          )}

          {p.composition && (
            <section>
              <h2>Composição</h2>
              <p>{p.composition}</p>
            </section>
          )}
          {guide && (
            <section>
              <h2>Guia de medidas</h2>
              <p style={{ whiteSpace: "pre-line" }}>{guide}</p>
            </section>
          )}
        </div>
      </main>
    </>
  );
}
