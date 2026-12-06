import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { readCart } from "@/lib/cart";
import { available, unitPrice } from "@/lib/catalog";
import { getRuntimeBinding } from "@/lib/supabase/runtime-env";
import type { CouponLine } from "@/lib/coupons";

export const storeOpen = () => getRuntimeBinding("STORE_OPEN", process.env.STORE_OPEN) === "true";
export const paymentsSimulated = () => getRuntimeBinding("PAYMENTS_SIMULATED", process.env.PAYMENTS_SIMULATED) === "true";

export type CheckoutItem = { variantId: string; productId: string; collectionId: string | null; name: string; size: string; color: string; unitCents: number; qty: number };

/**
 * Lê o carrinho e confere cada item no banco (preço, publicação, estoque).
 * Se algo mudou (item sumiu, esgotou ou a quantidade passou do estoque), volta ao carrinho para a pessoa revisar.
 */
export async function loadCheckoutCart() {
  const lines = await readCart();
  if (!lines.length) redirect("/carrinho");
  const sb = await createClient();
  const { data } = await sb
    .from("product_variants")
    .select("id,size,color,active,stock_on_hand,stock_reserved,product:products(id,name,collection_id,status,active,price_cents,promo_price_cents)")
    .in("id", lines.map((l) => l.v));
  const byId = new Map<string, any>((data ?? []).map((r: any) => [r.id, r]));
  const items: CheckoutItem[] = [];
  for (const l of lines) {
    const row = byId.get(l.v);
    const p: any = row ? (Array.isArray(row.product) ? row.product[0] : row.product) : null;
    if (!row || !row.active || !p || p.status !== "published" || !p.active || available(row) < l.q) redirect("/carrinho?erro=revisar");
    items.push({ variantId: row.id, productId: p.id, collectionId: p.collection_id ?? null, name: p.name, size: row.size, color: row.color, unitCents: unitPrice(p), qty: l.q });
  }
  const subtotal = items.reduce((s, i) => s + i.unitCents * i.qty, 0);
  const couponLines: CouponLine[] = items.map((i) => ({ productId: i.productId, collectionId: i.collectionId, unitCents: i.unitCents, qty: i.qty }));
  return { items, subtotal, couponLines };
}

export const maskZip = (z: string) => String(z).replace(/^(\d{5})(\d{3})$/, "$1-$2");
