import { adminClient } from "@/lib/supabase/admin";

export type CouponLine = { productId: string; collectionId: string | null; unitCents: number; qty: number };
export type CouponRow = {
  id: string; code: string; kind: "percent" | "fixed"; value: number; min_order_cents: number;
  max_uses: number | null; used_count: number; starts_at: string | null; ends_at: string | null; active: boolean;
};
export type CouponResult =
  | { ok: true; coupon: CouponRow; discountCents: number }
  | { ok: false; reason: "invalido" | "expirado" | "esgotado" | "minimo" | "escopo" };

/** Cálculo puro (sem banco): fácil de testar. Tudo em centavos inteiros. */
export function evaluateCoupon(
  c: CouponRow,
  scopes: { product_id: string | null; collection_id: string | null }[],
  lines: CouponLine[],
  now = new Date()
): CouponResult {
  if (!c.active) return { ok: false, reason: "invalido" };
  if ((c.starts_at && new Date(c.starts_at) > now) || (c.ends_at && new Date(c.ends_at) < now)) return { ok: false, reason: "expirado" };
  if (c.max_uses != null && c.used_count >= c.max_uses) return { ok: false, reason: "esgotado" };

  const subtotal = lines.reduce((s, l) => s + l.unitCents * l.qty, 0);
  if (subtotal < c.min_order_cents) return { ok: false, reason: "minimo" };

  const eligible = scopes.length
    ? lines.filter((l) => scopes.some((s) => (s.product_id && s.product_id === l.productId) || (s.collection_id && s.collection_id === l.collectionId)))
    : lines;
  const base = eligible.reduce((s, l) => s + l.unitCents * l.qty, 0);
  if (base <= 0) return { ok: false, reason: "escopo" };

  const raw = c.kind === "percent" ? Math.floor((base * Math.min(c.value, 100)) / 100) : c.value;
  return { ok: true, coupon: c, discountCents: Math.min(raw, base) };
}

/** Busca o cupom pelo código (sem diferenciar maiúsculas) e avalia. Só em código de servidor. */
export async function applyCoupon(code: string, lines: CouponLine[]): Promise<CouponResult> {
  const clean = code.trim().slice(0, 40);
  if (!clean || !/^[A-Za-z0-9_-]+$/.test(clean)) return { ok: false, reason: "invalido" };
  const sb = adminClient();
  const { data: c } = await sb.from("coupons").select("*").eq("code", clean).maybeSingle();
  if (!c) return { ok: false, reason: "invalido" };
  const { data: scopes } = await sb.from("coupon_scopes").select("product_id,collection_id").eq("coupon_id", c.id);
  return evaluateCoupon(c as CouponRow, scopes ?? [], lines);
}

export const COUPON_ERRORS: Record<string, string> = {
  invalido: "Cupom inválido.",
  expirado: "Este cupom não está dentro da validade.",
  esgotado: "Este cupom atingiu o limite de usos.",
  minimo: "O pedido não atingiu o valor mínimo deste cupom.",
  escopo: "Este cupom não vale para os itens do carrinho.",
};
