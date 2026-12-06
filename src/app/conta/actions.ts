"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireCustomer } from "@/lib/account";

const uuid = z.string().uuid();
const MAX_ADDRESSES = 5;

const profileSchema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z.string().transform((s) => s.replace(/\D/g, "")).refine((s) => s === "" || (s.length >= 10 && s.length <= 11)),
});

export async function saveProfile(fd: FormData) {
  const { sb, user } = await requireCustomer();
  const p = profileSchema.safeParse({ name: fd.get("name"), phone: String(fd.get("phone") ?? "") });
  if (!p.success) redirect("/conta?erro=dados");
  const { error } = await sb
    .from("profiles")
    .update({ full_name: p.data.name, phone: p.data.phone || null })
    .eq("id", user.id);
  redirect(error ? "/conta?erro=falha" : "/conta?ok=1");
}

const addressSchema = z.object({
  recipient: z.string().trim().min(2).max(120),
  label: z.string().trim().max(30).optional(),
  zip_code: z.string().transform((s) => s.replace(/\D/g, "")).refine((s) => s.length === 8),
  street: z.string().trim().min(2).max(120),
  number: z.string().trim().min(1).max(10),
  complement: z.string().trim().max(60).optional(),
  district: z.string().trim().min(2).max(80),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/),
});

export async function addAddress(fd: FormData) {
  const { sb, user } = await requireCustomer();
  const p = addressSchema.safeParse({
    recipient: fd.get("recipient"), label: fd.get("label") || undefined, zip_code: String(fd.get("zip_code") ?? ""),
    street: fd.get("street"), number: fd.get("number"), complement: fd.get("complement") || undefined,
    district: fd.get("district"), city: fd.get("city"), state: fd.get("state"),
  });
  if (!p.success) redirect("/conta?erro=endereco");

  const { count } = await sb.from("addresses").select("*", { count: "exact", head: true }).eq("user_id", user.id);
  if ((count ?? 0) >= MAX_ADDRESSES) redirect("/conta?erro=limite");

  const makeDefault = (count ?? 0) === 0 || fd.get("is_default") === "on";
  if (makeDefault) await sb.from("addresses").update({ is_default: false }).eq("user_id", user.id);
  const { error } = await sb.from("addresses").insert({
    user_id: user.id, ...p.data,
    label: p.data.label ?? null, complement: p.data.complement ?? null, is_default: makeDefault,
  });
  redirect(error ? "/conta?erro=falha" : "/conta?ok=1");
}

export async function deleteAddress(fd: FormData) {
  const { sb, user } = await requireCustomer();
  const id = uuid.safeParse(fd.get("id"));
  if (!id.success) redirect("/conta");
  await sb.from("addresses").delete().eq("id", id.data).eq("user_id", user.id);
  redirect("/conta?ok=1");
}

export async function setDefaultAddress(fd: FormData) {
  const { sb, user } = await requireCustomer();
  const id = uuid.safeParse(fd.get("id"));
  if (!id.success) redirect("/conta");
  await sb.from("addresses").update({ is_default: false }).eq("user_id", user.id);
  await sb.from("addresses").update({ is_default: true }).eq("id", id.data).eq("user_id", user.id);
  redirect("/conta?ok=1");
}

export async function changePassword(fd: FormData) {
  const { sb } = await requireCustomer("/conta/senha");
  const pw = String(fd.get("password") ?? "");
  if (pw.length < 8 || pw.length > 72) redirect("/conta/senha?erro=dados");
  if (pw !== String(fd.get("password2") ?? "")) redirect("/conta/senha?erro=senhas");
  const { error } = await sb.auth.updateUser({ password: pw });
  redirect(error ? "/conta/senha?erro=falha" : "/conta?ok=1");
}

export async function toggleFavorite(fd: FormData) {
  const slug = String(fd.get("slug") ?? "").replace(/[^a-z0-9-]/g, "");
  const back = `/produto/${slug}`;
  const { sb, user } = await requireCustomer(back);
  const pid = uuid.safeParse(fd.get("product"));
  if (!pid.success) redirect(back);
  const { data } = await sb.from("favorites").select("product_id").eq("user_id", user.id).eq("product_id", pid.data).maybeSingle();
  if (data) await sb.from("favorites").delete().eq("user_id", user.id).eq("product_id", pid.data);
  else await sb.from("favorites").insert({ user_id: user.id, product_id: pid.data });
  redirect(back);
}
