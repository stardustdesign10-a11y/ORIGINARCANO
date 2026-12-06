"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { MAX_LINES, MAX_QTY, readCart, writeCart } from "@/lib/cart";
import { persistCart } from "@/lib/cart-sync";

const uuid = z.string().uuid();
const qtySchema = z.coerce.number().int().min(0).max(MAX_QTY);

async function loadVariant(id: string) {
  const sb = await createClient();
  const { data } = await sb
    .from("product_variants")
    .select("id,active,stock_on_hand,stock_reserved,product:products(status,active)")
    .eq("id", id)
    .maybeSingle();
  if (!data) return null;
  const prod: any = Array.isArray(data.product) ? data.product[0] : data.product;
  if (!data.active || !prod || prod.status !== "published" || !prod.active) return null;
  return { id: data.id as string, avail: Math.max(0, data.stock_on_hand - data.stock_reserved) };
}

export async function addToCart(fd: FormData) {
  const slug = String(fd.get("slug") ?? "").replace(/[^a-z0-9-]/g, "");
  const back = `/produto/${slug}`;
  const id = uuid.safeParse(fd.get("variant"));
  if (!id.success) redirect(`${back}?erro=variante`);
  const qty = qtySchema.safeParse(fd.get("qty") ?? 1);
  if (!qty.success) redirect(`${back}?erro=variante`);
  if (qty.data < 1) redirect(`${back}?erro=variante`);

  const v = await loadVariant(id.data);
  if (!v) redirect(`${back}?erro=variante`);

  const cart = await readCart();
  const cur = cart.find((l) => l.v === v.id);
  if (v.avail < 1 || (cur && cur.q >= v.avail)) redirect(`${back}?erro=estoque`);

  const q = Math.min(MAX_QTY, v.avail, (cur?.q ?? 0) + qty.data);
  const lines = cur ? cart.map((l) => (l.v === v.id ? { ...l, q } : l)) : [...cart, { v: v.id, q }];
  if (lines.length > MAX_LINES) redirect(`${back}?erro=limite`);

  await writeCart(lines);
  await persistCart(lines);
  redirect("/carrinho");
}

export async function setQty(fd: FormData) {
  const id = uuid.safeParse(fd.get("variant"));
  if (!id.success) redirect("/carrinho");
  const qty = qtySchema.safeParse(fd.get("qty"));
  if (!qty.success) redirect("/carrinho");

  const cart = await readCart();
  if (!cart.some((l) => l.v === id.data)) redirect("/carrinho");

  let q = qty.data;
  if (q > 0) {
    const v = await loadVariant(id.data);
    q = v ? Math.min(q, v.avail) : 0;
  }
  const next = q < 1 ? cart.filter((l) => l.v !== id.data) : cart.map((l) => (l.v === id.data ? { ...l, q } : l));
  await writeCart(next);
  await persistCart(next);
  redirect("/carrinho");
}

export async function removeItem(fd: FormData) {
  const id = uuid.safeParse(fd.get("variant"));
  if (!id.success) redirect("/carrinho");
  const cart = await readCart();
  const next = cart.filter((l) => l.v !== id.data);
  await writeCart(next);
  await persistCart(next);
  redirect("/carrinho");
}
