import { createClient } from "@/lib/supabase/server";
import { MAX_LINES, MAX_QTY, readCart, writeCart, type CartLine } from "@/lib/cart";

type Sb = Awaited<ReturnType<typeof createClient>>;

async function myCartId(sb: Sb, userId: string, create: boolean): Promise<string | null> {
  const { data } = await sb.from("carts").select("id").eq("user_id", userId).order("updated_at", { ascending: false }).limit(1);
  if (data && data[0]) return data[0].id as string;
  if (!create) return null;
  const r = await sb.from("carts").insert({ user_id: userId }).select("id").single();
  return (r.data?.id as string | undefined) ?? null;
}

/** Espelha o carrinho do cookie na conta do cliente logado. Falhas aqui nunca quebram o carrinho. */
export async function persistCart(lines: CartLine[]) {
  try {
    const sb = await createClient();
    const {
      data: { user },
    } = await sb.auth.getUser();
    if (!user) return;
    const id = await myCartId(sb, user.id, lines.length > 0);
    if (!id) return;
    await sb.from("cart_items").delete().eq("cart_id", id);
    if (lines.length) {
      await sb.from("cart_items").insert(lines.map((l) => ({ cart_id: id, variant_id: l.v, quantity: l.q })));
    }
    await sb.from("carts").update({ updated_at: new Date().toISOString() }).eq("id", id);
  } catch (e) {
    console.error("carrinho: falha ao salvar na conta", e);
  }
}

/** Ao entrar: junta o carrinho salvo na conta com o do navegador (maior quantidade de cada item, sem somar duas vezes). */
export async function mergeCartOnLogin() {
  try {
    const sb = await createClient();
    const {
      data: { user },
    } = await sb.auth.getUser();
    if (!user) return;
    const id = await myCartId(sb, user.id, false);
    const saved: CartLine[] = [];
    if (id) {
      const { data } = await sb.from("cart_items").select("variant_id,quantity").eq("cart_id", id);
      for (const r of data ?? []) saved.push({ v: r.variant_id as string, q: Math.min(MAX_QTY, Math.max(1, Number(r.quantity))) });
    }
    const map = new Map<string, number>();
    for (const l of [...saved, ...(await readCart())]) map.set(l.v, Math.max(map.get(l.v) ?? 0, l.q));
    const merged: CartLine[] = [...map].slice(0, MAX_LINES).map(([v, q]) => ({ v, q }));
    await writeCart(merged);
    await persistCart(merged);
  } catch (e) {
    console.error("carrinho: falha ao juntar na entrada", e);
  }
}
