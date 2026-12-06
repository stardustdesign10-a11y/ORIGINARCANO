"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { adminClient } from "@/lib/supabase/admin";
import { audit } from "@/lib/audit";
import { NEXT_STATUS } from "@/lib/orders";

const input = z.object({
  number: z.coerce.number().int().positive(),
  to: z.enum(["preparing", "shipped", "in_transit", "delivered"]),
  carrier: z.string().trim().max(60).optional(),
  tracking: z.string().trim().max(60).optional(),
  note: z.string().trim().max(200).optional(),
});

export async function changeStatus(fd: FormData) {
  const { user } = await requireStaff(["operations"]);
  const p = input.safeParse({
    number: fd.get("number"), to: fd.get("to"),
    carrier: String(fd.get("carrier") ?? ""), tracking: String(fd.get("tracking") ?? ""), note: String(fd.get("note") ?? ""),
  });
  if (!p.success) redirect("/admin/pedidos?erro=dados");
  const back = (e: string) => redirect(`/admin/pedidos/${p.data.number}?erro=${e}`);
  const sb = adminClient();

  const { data: o } = await sb.from("orders").select("id,status").eq("number", p.data.number).maybeSingle();
  if (!o) redirect("/admin/pedidos?erro=dados");
  if (!NEXT_STATUS[o.status]?.includes(p.data.to)) back("transicao");
  if (p.data.to === "shipped" && (!p.data.carrier || !p.data.tracking)) back("rastreio");

  // Só muda se o status ainda for o que a tela mostrou (evita duas pessoas mudarem ao mesmo tempo).
  const { data: upd, error } = await sb.from("orders").update({ status: p.data.to }).eq("id", o.id).eq("status", o.status).select("id");
  if (error || !upd?.length) back("concorrencia");

  await sb.from("order_status_history").insert({ order_id: o.id, from_status: o.status, to_status: p.data.to, note: p.data.note || null, changed_by: user.id });
  const now = new Date().toISOString();
  if (p.data.to === "shipped") {
    await sb.from("shipments").upsert({ order_id: o.id, carrier: p.data.carrier, tracking_code: p.data.tracking, shipped_at: now }, { onConflict: "order_id" });
  } else if (p.data.to === "delivered") {
    await sb.from("shipments").upsert({ order_id: o.id, delivered_at: now }, { onConflict: "order_id" });
  }
  await audit(user.id, "order.status", "orders", o.id, { numero: p.data.number, de: o.status, para: p.data.to });
  revalidatePath("/admin/pedidos");
  redirect(`/admin/pedidos/${p.data.number}?ok=1`);
}

/** Cancela só pedido que ainda aguarda pagamento (libera a reserva e o cupom). Pedido pago exige reembolso, fase 3. */
export async function cancelOrderAdmin(fd: FormData) {
  const { user } = await requireStaff(["operations"]);
  const n = z.coerce.number().int().positive().safeParse(fd.get("number"));
  if (!n.success) redirect("/admin/pedidos?erro=dados");
  const sb = adminClient();
  const { data: o } = await sb.from("orders").select("id").eq("number", n.data).maybeSingle();
  if (!o) redirect("/admin/pedidos?erro=dados");
  const { data: ok } = await sb.rpc("cancel_order", { p_order: o.id, p_note: "cancelado pela equipe", p_user: user.id });
  if (!ok) redirect(`/admin/pedidos/${n.data}?erro=transicao`);
  await audit(user.id, "order.cancel", "orders", o.id, { numero: n.data });
  revalidatePath("/admin/pedidos");
  redirect(`/admin/pedidos/${n.data}?ok=1`);
}
