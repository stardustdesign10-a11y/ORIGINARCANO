"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { adminClient } from "@/lib/supabase/admin";
import { audit } from "@/lib/audit";

const schema = z.object({
  variant_id: z.string().uuid(),
  kind: z.enum(["entry", "exit", "adjustment"]),
  qty: z.coerce.number().int().min(0).max(100000),
  reason: z.string().trim().max(200),
});

export async function moveStock(fd: FormData) {
  const { user } = await requireStaff(["operations"]);
  const p = schema.safeParse({ variant_id: fd.get("variant_id"), kind: fd.get("kind"), qty: fd.get("qty"), reason: fd.get("reason") ?? "" });
  if (!p.success) redirect("/admin/estoque?erro=dados");
  if (p.data.kind === "adjustment" && p.data.reason.length < 3) redirect("/admin/estoque?erro=motivo");
  const { error } = await adminClient().rpc("apply_stock_movement", {
    p_variant: p.data.variant_id, p_kind: p.data.kind, p_qty: p.data.qty,
    p_reason: p.data.reason || (p.data.kind === "entry" ? "entrada" : "saída"), p_user: user.id,
  });
  if (error) {
    const m = error.message ?? "";
    const code = m.includes("saldo_insuficiente") ? "saldo" : m.includes("abaixo_do_reservado") ? "reservado" : m.includes("quantidade_invalida") ? "qtd" : "salvar";
    redirect(`/admin/estoque?erro=${code}`);
  }
  await audit(user.id, `stock.${p.data.kind}`, "product_variants", p.data.variant_id, { qty: p.data.qty });
  revalidatePath("/admin/estoque");
  redirect("/admin/estoque?ok=1");
}
