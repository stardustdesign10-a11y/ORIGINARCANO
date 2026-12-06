"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { adminClient } from "@/lib/supabase/admin";
import { audit } from "@/lib/audit";
import { slugify } from "@/lib/format";

const base = z.object({ name: z.string().trim().min(2).max(60), position: z.coerce.number().int().min(0).max(999) });

export async function addCategory(fd: FormData) {
  const { user } = await requireStaff(["operations"]);
  const p = base.safeParse({ name: fd.get("name"), position: fd.get("position") || 0 });
  if (!p.success) redirect("/admin/categorias?erro=dados");
  const { error } = await adminClient().from("categories").insert({ name: p.data.name, slug: slugify(p.data.name), position: p.data.position });
  if (error) redirect(`/admin/categorias?erro=${error.code === "23505" ? "duplicada" : "salvar"}`);
  await audit(user.id, "category.create", "categories", undefined, { name: p.data.name });
  revalidatePath("/admin/categorias");
  redirect("/admin/categorias?ok=1");
}

export async function updateCategory(fd: FormData) {
  const { user } = await requireStaff(["operations"]);
  const id = z.string().uuid().safeParse(fd.get("id"));
  const p = base.safeParse({ name: fd.get("name"), position: fd.get("position") || 0 });
  if (!id.success || !p.success) redirect("/admin/categorias?erro=dados");
  const { error } = await adminClient().from("categories").update({ name: p.data.name, position: p.data.position, active: fd.get("active") === "on" }).eq("id", id.data);
  if (error) redirect("/admin/categorias?erro=salvar");
  await audit(user.id, "category.update", "categories", id.data);
  revalidatePath("/admin/categorias");
  redirect("/admin/categorias?ok=1");
}

export async function deleteCategory(fd: FormData) {
  const { user } = await requireStaff(["operations"]);
  const id = z.string().uuid().safeParse(fd.get("id"));
  if (!id.success) redirect("/admin/categorias?erro=dados");
  const { error } = await adminClient().from("categories").delete().eq("id", id.data);
  if (error) redirect("/admin/categorias?erro=em-uso");
  await audit(user.id, "category.delete", "categories", id.data);
  revalidatePath("/admin/categorias");
  redirect("/admin/categorias?ok=1");
}
