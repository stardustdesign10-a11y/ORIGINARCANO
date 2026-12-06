"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { adminClient } from "@/lib/supabase/admin";
import { audit } from "@/lib/audit";
import { parseMoney, brtInputToIso } from "@/lib/format";

const optInt = z.preprocess((v) => (v === "" || v == null ? null : Number(v)), z.number().int().min(1).max(1_000_000).nullable());
const schema = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,30}$/),
  kind: z.enum(["percent", "fixed"]),
  max_uses: optInt,
});

type Parsed = { row: Record<string, unknown>; products: string[]; collections: string[] } | null;

function parse(fd: FormData): Parsed {
  const p = schema.safeParse({ code: fd.get("code"), kind: fd.get("kind"), max_uses: fd.get("max_uses") });
  if (!p.success) return null;
  const kind = p.data.kind;
  let value: number;
  if (kind === "percent") {
    value = Number(fd.get("value"));
    if (!Number.isInteger(value) || value < 1 || value > 100) return null;
  } else {
    const m = parseMoney(fd.get("value"));
    if (!m) return null;
    value = m;
  }
  const min = parseMoney(fd.get("min_order"));
  if (min === undefined) return null;
  const starts = String(fd.get("starts_at") ?? "");
  const ends = String(fd.get("ends_at") ?? "");
  if ((starts && Number.isNaN(Date.parse(starts))) || (ends && Number.isNaN(Date.parse(ends)))) return null;
  const starts_at = brtInputToIso(starts);
  const ends_at = brtInputToIso(ends);
  if (starts_at && ends_at && ends_at <= starts_at) return null;
  const products = String(fd.get("products") ?? "").split(",").map((s) => s.trim()).filter(Boolean).slice(0, 50);
  const collections = fd.getAll("collections").map(String).filter((s) => z.string().uuid().safeParse(s).success);
  return {
    row: { code: p.data.code, kind, value, min_order_cents: min ?? 0, max_uses: p.data.max_uses, starts_at, ends_at, active: fd.get("active") === "on" },
    products,
    collections,
  };
}

/** Troca o escopo do cupom: códigos de produto (internos) e coleções. */
async function saveScopes(couponId: string, products: string[], collections: string[]) {
  const sb = adminClient();
  await sb.from("coupon_scopes").delete().eq("coupon_id", couponId);
  const rows: { coupon_id: string; product_id?: string; collection_id?: string }[] = [];
  if (products.length) {
    const { data } = await sb.from("products").select("id").in("code", products);
    for (const p of data ?? []) rows.push({ coupon_id: couponId, product_id: p.id });
  }
  for (const c of collections) rows.push({ coupon_id: couponId, collection_id: c });
  if (rows.length) await sb.from("coupon_scopes").insert(rows);
  return products.length > 0 && !rows.some((r) => r.product_id);  // códigos informados, nenhum achado
}

export async function saveCoupon(fd: FormData) {
  const { user } = await requireStaff(["marketing"]);
  const id = String(fd.get("id") ?? "");
  const back = (e: string) => redirect(`/admin/cupons?erro=${e}`);
  const p = parse(fd);
  if (!p) back("dados");
  const sb = adminClient();
  let cid = id;
  if (id) {
    if (!z.string().uuid().safeParse(id).success) back("dados");
    const { error } = await sb.from("coupons").update(p!.row).eq("id", id);
    if (error) back(error.code === "23505" ? "duplicado" : "salvar");
  } else {
    const { data, error } = await sb.from("coupons").insert(p!.row).select("id").single();
    if (error || !data) back(error?.code === "23505" ? "duplicado" : "salvar");
    cid = data!.id;
  }
  const missing = await saveScopes(cid, p!.products, p!.collections);
  await audit(user.id, id ? "coupon.update" : "coupon.create", "coupons", cid, { code: p!.row.code });
  revalidatePath("/admin/cupons");
  redirect(`/admin/cupons?${missing ? "erro=produto" : "ok=1"}`);
}

export async function deleteCoupon(fd: FormData) {
  const { user } = await requireStaff(["marketing"]);
  const id = z.string().uuid().safeParse(fd.get("id"));
  if (!id.success) redirect("/admin/cupons?erro=dados");
  // Cupom já usado em pedido não pode ser apagado: desative.
  const { error } = await adminClient().from("coupons").delete().eq("id", id.data);
  if (error) redirect("/admin/cupons?erro=em-uso");
  await audit(user.id, "coupon.delete", "coupons", id.data);
  revalidatePath("/admin/cupons");
  redirect("/admin/cupons?ok=1");
}
