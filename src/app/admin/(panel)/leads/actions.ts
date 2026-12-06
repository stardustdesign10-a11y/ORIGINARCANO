"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { adminClient } from "@/lib/supabase/admin";
import { audit } from "@/lib/audit";

export async function unsubscribeSubscriber(formData: FormData) {
  const { user } = await requireStaff(["marketing"]);
  const email = z.string().trim().email().max(254).safeParse(formData.get("email"));
  if (!email.success) redirect("/admin/leads?erro=email");

  const { data, error } = await adminClient()
    .from("subscribers")
    .update({ unsubscribed_at: new Date().toISOString() })
    .eq("email", email.data)
    .is("unsubscribed_at", null)
    .select("email");
  if (error) {
    console.error("erro ao atualizar consentimento do inscrito", error.code);
    redirect("/admin/leads?erro=salvar");
  }
  if (data?.length) await audit(user.id, "subscriber.unsubscribe", "subscribers", undefined);
  revalidatePath("/admin/leads");
  redirect("/admin/leads");
}
