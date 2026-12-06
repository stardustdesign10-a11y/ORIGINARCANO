import type { Metadata } from "next";
import PublicHeader from "@/components/PublicHeader";
import { createClient } from "@/lib/supabase/server";
import { MAX_QTY, readCart } from "@/lib/cart";
import { available, sortImages, unitPrice } from "@/lib/catalog";
import { formatBRL } from "@/lib/format";
import { removeItem, setQty } from "./actions";

export const metadata: Metadata = { title: "Carrinho", robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const sp = await searchParams;
  const lines = await readCart();
  let rows: any[] = [];
  if (lines.length) {
    const sb = await createClient();
    const { data } = await sb
      .from("product_variants")
      .select(
        "id,size,color,active,stock_on_hand,stock_reserved,product:products(name,slug,status,active,price_cents,promo_price_cents,images:product_images(url,alt,position))"
      )
      .in("id", lines.map((l) => l.v));
    rows = data ?? [];
  }
  const byId = new Map<string, any>(rows.map((r) => [r.id, r]));

  const items = lines.map((l) => {
    const row = byId.get(l.v);
    const prod: any = row ? (Array.isArray(row.product) ? row.product[0] : row.product) : null;
    const ok = !!row && row.active && !!prod && prod.status === "published" && prod.active;
    const avail = ok ? available(row) : 0;
    const qty = Math.min(l.q, avail);
    return { l, row, prod, ok, avail, qty };
  });
  const total = items.reduce((s, i) => (i.ok && i.qty > 0 ? s + unitPrice(i.prod) * i.qty : s), 0);

  return (
    <>
      <PublicHeader />
      <main className="shop">
        <p className="mono">ARCANO</p>
        <h1>Carrinho</h1>
        {sp.erro === "revisar" && <p className="msg">Algum item mudou de preço ou de estoque. Revise o carrinho e tente finalizar de novo.</p>}

        {items.length === 0 ? (
          <p>
            Seu carrinho está vazio. <a href="/loja">Ver as peças</a>.
          </p>
        ) : (
          <>
            <div className="cart">
              {items.map(({ l, row, prod, ok, avail, qty }) => (
                <div className="line" key={l.v}>
                  <div className="th">
                    {ok && sortImages(prod.images)[0] && (
                      <img src={sortImages(prod.images)[0].url} alt={sortImages(prod.images)[0].alt ?? prod.name} loading="lazy" />
                    )}
                  </div>
                  <div>
                    {ok ? (
                      <>
                        <a href={`/produto/${prod.slug}`}><b>{prod.name}</b></a>
                        <p className="mono">{row.size} · {row.color}</p>
                        <p className="mono">{formatBRL(unitPrice(prod))}</p>
                        {avail === 0 && <p className="msg">Esgotado. Remova este item para continuar.</p>}
                        {avail > 0 && l.q > avail && <p className="msg">Restam apenas {avail} unidade(s). A quantidade foi ajustada.</p>}
                      </>
                    ) : (
                      <p className="msg">Este item não está mais disponível.</p>
                    )}
                    <div className="row" style={{ marginTop: 8 }}>
                      {ok && avail > 0 && (
                        <form action={setQty} className="row" style={{ margin: 0 }}>
                          <input type="hidden" name="variant" value={l.v} />
                          <label style={{ flex: "0 0 90px", margin: 0 }}>
                            <span className="mono">Qtd.</span>
                            <input name="qty" type="number" min={0} max={Math.min(MAX_QTY, avail)} defaultValue={qty} />
                          </label>
                          <button className="btn o" type="submit">Atualizar</button>
                        </form>
                      )}
                      <form action={removeItem} style={{ margin: 0 }}>
                        <input type="hidden" name="variant" value={l.v} />
                        <button className="btn o" type="submit">Remover</button>
                      </form>
                    </div>
                  </div>
                  <div className="mono sub">{ok && qty > 0 ? formatBRL(unitPrice(prod) * qty) : "-"}</div>
                </div>
              ))}
            </div>
            <p className="total mono">Subtotal: {formatBRL(total)}</p>
            <p><small>Frete e cupom são calculados na finalização da compra.</small></p>
            <p><a className="btn" href="/checkout">Finalizar compra</a></p>
          </>
        )}
      </main>
    </>
  );
}
