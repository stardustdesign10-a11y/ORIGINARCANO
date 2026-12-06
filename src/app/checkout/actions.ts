"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireCustomer } from "@/lib/account";
import { adminClient } from "@/lib/supabase/admin";
import { writeCart } from "@/lib/cart";
import { persistCart } from "@/lib/cart-sync";
import { loadCheckoutCart, paymentsSimulated, storeOpen } from "@/lib/checkout";
import { applyCoupon } from "@/lib/coupons";
import { getShippingConfig, quoteShipping } from "@/lib/shipping";

const uuid = z.string().uuid();

export async function placeOrder(fd: FormData) {
  if (!storeOpen()) redirect("/checkout");
  const { sb, user } = await requireCustomer("/checkout");
  const addrId = uuid.safeParse(fd.get("endereco"));
  if (!addrId.success) redirect("/checkout");
  const { data: a } = await sb.from("addresses").select("*").eq("id", addrId.data).eq("user_id", user.id).maybeSingle();
  if (!a) redirect("/checkout");
  const back = (e: string) => redirect(`/checkout/revisao?endereco=${a.id}&erro=${e}`);

  // Tudo é recalculado aqui: o navegador não decide preço, desconto nem frete.
  const { items, subtotal, couponLines } = await loadCheckoutCart();
  let discount = 0;
  let couponId: string | null = null;
  const code = String(fd.get("cupom") ?? "").trim();
  if (code) {
    const r = await applyCoupon(code, couponLines);
    if (!r.ok) back(r.reason);
    else { discount = r.discountCents; couponId = r.coupon.id; }
  }
  const ship = quoteShipping(await getShippingConfig(), subtotal - discount);

  const address = {
    recipient: a.recipient, label: a.label ?? null, zip_code: a.zip_code, street: a.street, number: a.number,
    complement: a.complement ?? null, district: a.district, city: a.city, state: a.state,
  };
  const { data: number, error } = await adminClient().rpc("create_order", {
    p_user: user.id,
    p_address: address,
    p_method: ship.method,
    p_shipping: ship.cents,
    p_coupon: couponId,
    p_discount: discount,
    p_items: items.map((i) => ({ v: i.variantId, q: i.qty })),
  });
  if (error || number == null) {
    const m = error?.message ?? "";
    if (m.includes("sem_estoque") || m.includes("item_indisponivel")) redirect("/carrinho?erro=revisar");
    if (m.includes("cupom_indisponivel")) back("esgotado");
    console.error("checkout: falha ao criar pedido", m);
    back("falha");
  }
  await writeCart([]);
  await persistCart([]);
  redirect(`/checkout/pedido/${number}`);
}

async function myOrder(number: string) {
  const { sb, user } = await requireCustomer("/conta/pedidos");
  const n = z.coerce.number().int().positive().safeParse(number);
  if (!n.success) redirect("/conta/pedidos");
  const { data } = await sb.from("orders").select("id,status,number").eq("number", n.data).eq("user_id", user.id).maybeSingle();
  if (!data) redirect("/conta/pedidos");
  return { order: data, user };
}

/** SOMENTE para testes: aprova o pagamento sem cobrar. Fica desligado se PAYMENTS_SIMULATED não for "true". */
export async function simulatePayment(fd: FormData) {
  if (!paymentsSimulated()) redirect("/conta/pedidos");
  const { order } = await myOrder(String(fd.get("number")));
  const { data: ok } = await adminClient().rpc("mark_order_paid", {
    p_order: order.id, p_provider: "simulado", p_ref: `sim-${order.id}`, p_method: "other",
  });
  revalidatePath(`/checkout/pedido/${order.number}`);
  redirect(`/checkout/pedido/${order.number}${ok ? "" : "?erro=expirado"}`);
}

export async function cancelMyOrder(fd: FormData) {
  const { order, user } = await myOrder(String(fd.get("number")));
  await adminClient().rpc("cancel_order", { p_order: order.id, p_note: "cancelado pelo cliente", p_user: user.id });
  revalidatePath("/conta/pedidos");
  redirect(`/checkout/pedido/${order.number}`);
}
