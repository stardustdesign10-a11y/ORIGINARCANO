"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { adminClient } from "@/lib/supabase/admin";
import { audit } from "@/lib/audit";

const roleSchema = z.enum(["owner", "operations", "finance", "marketing"]);

export async function addRole(formData: FormData) {
  const { user } = await requireStaff([]); // somente owner
  const email = z.string().email().safeParse(String(formData.get("email") ?? "").trim().toLowerCase());
  const role = roleSchema.safeParse(formData.get("role"));
  if (!email.success || !role.success) redirect("/admin/usuarios?erro=dados");

  const a = adminClient();
  const { data } = await a.auth.admin.listUsers({ page: 1, perPage: 1000 });
  let target = data?.users.find((u) => u.email?.toLowerCase() === email.data);
  if (!target) {
    const inv = await a.auth.admin.inviteUserByEmail(email.data, {
      redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/admin/login`,
    });
    if (inv.error || !inv.data.user) redirect("/admin/usuarios?erro=convite");
    target = inv.data.user;
  }
  await a.from("staff_roles").upsert({ user_id: target.id, role: role.data });
  await audit(user.id, "staff.add_role", "staff_roles", target.id, { role: role.data });
  revalidatePath("/admin/usuarios");
  redirect("/admin/usuarios?ok=1");
}

export async function removeRole(formData: FormData) {
  const { user } = await requireStaff([]);
  const userId = z.string().uuid().safeParse(formData.get("user_id"));
  const role = roleSchema.safeParse(formData.get("role"));
  if (!userId.success || !role.success) redirect("/admin/usuarios?erro=dados");

  const a = adminClient();
  if (role.data === "owner") {
    const { count } = await a.from("staff_roles").select("*", { count: "exact", head: true }).eq("role", "owner");
    if ((count ?? 0) <= 1) redirect("/admin/usuarios?erro=ultimo-owner");
  }
  await a.from("staff_roles").delete().eq("user_id", userId.data).eq("role", role.data);
  await audit(user.id, "staff.remove_role", "staff_roles", userId.data, { role: role.data });
  revalidatePath("/admin/usuarios");
  redirect("/admin/usuarios?ok=1");
}
