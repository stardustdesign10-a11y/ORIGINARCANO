"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/auth";
import { adminClient } from "@/lib/supabase/admin";
import { audit } from "@/lib/audit";
import { CONTENT_FIELDS } from "@/lib/content";

function valid(kind: string, v: string) {
  if (!v) return true;
  if (kind === "url") return /^https:\/\/[^\s]+$/.test(v);
  if (kind === "email") return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  if (kind === "datetime") return !Number.isNaN(Date.parse(v));
  return true;
}

export async function saveContent(formData: FormData) {
  const { user } = await requireStaff(["marketing"]);
  const rows: { key: string; value: string; updated_by: string; updated_at: string }[] = [];
  for (const f of CONTENT_FIELDS) {
    const v = String(formData.get(f.key) ?? "").trim().slice(0, f.max);
    if (!valid(f.kind, v)) redirect(`/admin/conteudo?erro=${f.key}`);
    rows.push({ key: f.key, value: v, updated_by: user.id, updated_at: new Date().toISOString() });
  }
  const { error } = await adminClient().from("site_content").upsert(rows);
  if (error) redirect("/admin/conteudo?erro=salvar");
  await audit(user.id, "content.update", "site_content", undefined, { campos: rows.map((r) => r.key) });
  revalidatePath("/admin/conteudo");
  redirect("/admin/conteudo?ok=1");
}
