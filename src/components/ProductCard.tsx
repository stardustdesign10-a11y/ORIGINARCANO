import { available, sortImages } from "@/lib/catalog";
import { formatBRL } from "@/lib/format";

export default function ProductCard({ p }: { p: any }) {
  const img = sortImages(p.images)[0];
  const soldOut = !(p.variants ?? []).some((v: any) => available(v) > 0);
  return (
    <a className="pc" href={`/produto/${p.slug}`}>
      <div className="ph">
        {img && <img src={img.url} alt={img.alt ?? p.name} loading="lazy" />}
        {soldOut && <span className="tag mono">Esgotado</span>}
      </div>
      <span className="pn">{p.name}</span>
      <span className="pp mono">
        {p.promo_price_cents != null ? (
          <>
            <s>{formatBRL(p.price_cents)}</s> {formatBRL(p.promo_price_cents)}
          </>
        ) : (
          formatBRL(p.price_cents)
        )}
      </span>
    </a>
  );
}
