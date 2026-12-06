"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/auth";
import { adminClient } from "@/lib/supabase/admin";
import { audit } from "@/lib/audit";
import { parseMoney } from "@/lib/format";

export async function saveShipping(fd: FormData) {
  const { user } = await requireStaff([]);
  const flat = parseMoney(fd.get("flat"));
  const freeRaw = String(fd.get("free_over") ?? "").trim();
  const free = freeRaw ? parseMoney(fd.get("free_over")) : null;
  if (flat == null || free === undefined) redirect("/admin/configuracoes?erro=dados");
  const { error } = await adminClient().from("settings").upsert({ key: "shipping", value: { flat_cents: flat, free_over_cents: free }, is_secret: false });
  if (error) redirect("/admin/configuracoes?erro=salvar");
  await audit(user.id, "settings.shipping", "settings", "shipping", { flat_cents: flat, free_over_cents: free });
  revalidatePath("/admin/configuracoes");
  redirect("/admin/configuracoes?ok=1");
}
