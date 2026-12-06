"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { adminClient } from "@/lib/supabase/admin";
import { audit } from "@/lib/audit";
import { slugify, brtInputToIso } from "@/lib/format";

const schema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z.string().trim().max(80).optional(),
  description: z.string().trim().max(2000).optional(),
  cover_url: z.string().trim().max(500).optional(),
  status: z.enum(["draft", "scheduled", "published", "archived"]),
  launch_at: z.string().trim().max(20).optional(),
});

export async function saveCollection(fd: FormData) {
  const { user } = await requireStaff(["marketing", "operations"]);
  const id = String(fd.get("id") ?? "");
  const p = schema.safeParse({
    name: fd.get("name"), slug: fd.get("slug") || undefined, description: fd.get("description") || undefined,
    cover_url: fd.get("cover_url") || undefined, status: fd.get("status"), launch_at: fd.get("launch_at") || undefined,
  });
  if (!p.success) redirect(`/admin/colecoes/${id || "novo"}?erro=dados`);
  const d = p.data;
  if (d.cover_url && !/^https:\/\//.test(d.cover_url)) redirect(`/admin/colecoes/${id || "novo"}?erro=capa`);
  const launch = brtInputToIso(d.launch_at ?? "");
  if (d.status === "scheduled" && !launch) redirect(`/admin/colecoes/${id || "novo"}?erro=data`);
  const row = {
    name: d.name, slug: slugify(d.slug || d.name), description: d.description ?? null,
    cover_url: d.cover_url ?? null, status: d.status, launch_at: launch,
  };
  const a = adminClient();
  if (!id) {
    const { data, error } = await a.from("collections").insert(row).select("id").single();
    if (error || !data) redirect(`/admin/colecoes/novo?erro=${error?.code === "23505" ? "duplicada" : "salvar"}`);
    await audit(user.id, "collection.create", "collections", data.id, { name: d.name });
    revalidatePath("/admin/colecoes");
    redirect(`/admin/colecoes/${data.id}?ok=1`);
  }
  const { error } = await a.from("collections").update(row).eq("id", id);
  if (error) redirect(`/admin/colecoes/${id}?erro=${error.code === "23505" ? "duplicada" : "salvar"}`);
  await audit(user.id, "collection.update", "collections", id, { status: d.status });
  revalidatePath("/admin/colecoes");
  redirect(`/admin/colecoes/${id}?ok=1`);
}

export async function deleteCollection(fd: FormData) {
  const { user } = await requireStaff(["marketing", "operations"]);
  const id = z.string().uuid().safeParse(fd.get("id"));
  if (!id.success) redirect("/admin/colecoes?erro=dados");
  const a = adminClient();
  await a.from("products").update({ collection_id: null }).eq("collection_id", id.data);
  const { error } = await a.from("collections").delete().eq("id", id.data);
  if (error) redirect("/admin/colecoes?erro=salvar");
  await audit(user.id, "collection.delete", "collections", id.data);
  revalidatePath("/admin/colecoes");
  redirect("/admin/colecoes?ok=1");
}
