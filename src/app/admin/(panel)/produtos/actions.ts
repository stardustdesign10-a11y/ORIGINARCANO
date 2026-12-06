"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { adminClient } from "@/lib/supabase/admin";
import { audit } from "@/lib/audit";
import { slugify, parseMoney } from "@/lib/format";

const uuid = z.string().uuid();
const opt = (max: number) => z.string().trim().max(max).optional();

const productSchema = z.object({
  code: z.string().trim().min(2).max(40).regex(/^[A-Za-z0-9._-]+$/),
  name: z.string().trim().min(2).max(120),
  slug: opt(80),
  description: opt(4000),
  composition: opt(500),
  size_guide: opt(2000),
  category_id: uuid.or(z.literal("")),
  collection_id: uuid.or(z.literal("")),
  status: z.enum(["draft", "published", "archived"]),
});

/** Para publicar: precisa ter ao menos uma variante ativa e uma foto. */
async function canPublish(productId: string) {
  const a = adminClient();
  const [v, i] = await Promise.all([
    a.from("product_variants").select("*", { count: "exact", head: true }).eq("product_id", productId).eq("active", true),
    a.from("product_images").select("*", { count: "exact", head: true }).eq("product_id", productId),
  ]);
  return (v.count ?? 0) > 0 && (i.count ?? 0) > 0;
}

export async function saveProduct(fd: FormData) {
  const { user } = await requireStaff(["operations"]);
  const id = String(fd.get("id") ?? "");
  const back = `/admin/produtos/${id || "novo"}`;
  const p = productSchema.safeParse({
    code: fd.get("code"), name: fd.get("name"), slug: fd.get("slug") || undefined,
    description: fd.get("description") || undefined, composition: fd.get("composition") || undefined,
    size_guide: fd.get("size_guide") || undefined, category_id: fd.get("category_id") ?? "",
    collection_id: fd.get("collection_id") ?? "", status: fd.get("status"),
  });
  if (!p.success) redirect(`${back}?erro=dados`);
  const price = parseMoney(fd.get("price"));
  const promo = parseMoney(fd.get("promo_price"));
  if (typeof price !== "number") redirect(`${back}?erro=preco`);
  if (promo === undefined || (promo !== null && promo >= price)) redirect(`${back}?erro=promo`);
  const d = p.data;
  if (d.status === "published" && (!id || !(await canPublish(id)))) redirect(`${back}?erro=publicar`);

  const row = {
    code: d.code, name: d.name, slug: slugify(d.slug || d.name), description: d.description ?? null,
    composition: d.composition ?? null, size_guide: d.size_guide ? { text: d.size_guide } : null,
    category_id: d.category_id || null, collection_id: d.collection_id || null,
    price_cents: price, promo_price_cents: promo, status: d.status, active: fd.get("active") === "on",
  };
  const a = adminClient();
  if (!id) {
    const { data, error } = await a.from("products").insert(row).select("id").single();
    if (error || !data) redirect(`${back}?erro=${error?.code === "23505" ? "duplicado" : "salvar"}`);
    await audit(user.id, "product.create", "products", data.id, { code: d.code });
    revalidatePath("/admin/produtos");
    redirect(`/admin/produtos/${data.id}?ok=1`);
  }
  const { error } = await a.from("products").update(row).eq("id", id);
  if (error) redirect(`${back}?erro=${error.code === "23505" ? "duplicado" : "salvar"}`);
  await audit(user.id, "product.update", "products", id, { status: d.status });
  revalidatePath("/admin/produtos");
  redirect(`${back}?ok=1`);
}

export async function duplicateProduct(fd: FormData) {
  const { user } = await requireStaff(["operations"]);
  const id = uuid.safeParse(fd.get("id"));
  if (!id.success) redirect("/admin/produtos?erro=dados");
  const a = adminClient();
  const { data: p } = await a.from("products").select("*").eq("id", id.data).maybeSingle();
  if (!p) redirect("/admin/produtos?erro=dados");
  const tag = Math.random().toString(36).slice(2, 6).toUpperCase();
  const { id: _old, created_at: _c, updated_at: _u, ...rest } = p;
  const { data: np, error } = await a.from("products")
    .insert({ ...rest, code: `${p.code}-COPIA-${tag}`.slice(0, 40), slug: `${p.slug}-copia-${tag.toLowerCase()}`, name: `${p.name} (cópia)`, status: "draft" })
    .select("id").single();
  if (error || !np) redirect("/admin/produtos?erro=salvar");
  const [{ data: vs }, { data: ims }] = await Promise.all([
    a.from("product_variants").select("size,color,low_stock_alert").eq("product_id", id.data),
    a.from("product_images").select("url,alt,position").eq("product_id", id.data),
  ]);
  if (vs?.length) {
    await a.from("product_variants").insert(vs.map((v) => ({
      product_id: np.id, size: v.size, color: v.color, low_stock_alert: v.low_stock_alert, stock_on_hand: 0,
      sku: `${np.id.slice(0, 6)}-${slugify(v.size)}-${slugify(v.color)}`.toUpperCase(),
    })));
  }
  if (ims?.length) await a.from("product_images").insert(ims.map((i) => ({ product_id: np.id, url: i.url, alt: i.alt, position: i.position })));
  await audit(user.id, "product.duplicate", "products", np.id, { origem: id.data });
  redirect(`/admin/produtos/${np.id}?ok=1`);
}

export async function bulkProducts(fd: FormData) {
  const { user } = await requireStaff(["operations"]);
  const ids = fd.getAll("ids").map(String).filter((x) => uuid.safeParse(x).success);
  const action = String(fd.get("action") ?? "");
  if (!ids.length || !["publish", "unpublish", "archive", "activate", "deactivate", "delete"].includes(action)) redirect("/admin/produtos?erro=selecao");
  const a = adminClient();
  let done = 0, skipped = 0;
  for (const id of ids) {
    let ok = true;
    if (action === "publish") {
      ok = await canPublish(id);
      if (ok) ok = !(await a.from("products").update({ status: "published" }).eq("id", id)).error;
    } else if (action === "unpublish") ok = !(await a.from("products").update({ status: "draft" }).eq("id", id)).error;
    else if (action === "archive") ok = !(await a.from("products").update({ status: "archived" }).eq("id", id)).error;
    else if (action === "activate") ok = !(await a.from("products").update({ active: true }).eq("id", id)).error;
    else if (action === "deactivate") ok = !(await a.from("products").update({ active: false }).eq("id", id)).error;
    else ok = !(await a.from("products").delete().eq("id", id)).error;   // falha se tiver pedidos ou histórico de estoque
    ok ? done++ : skipped++;
  }
  await audit(user.id, `product.bulk_${action}`, "products", undefined, { ids, done, skipped });
  revalidatePath("/admin/produtos");
  redirect(`/admin/produtos?ok=1&feitos=${done}&pulados=${skipped}`);
}

/* ---------- variantes (tamanho x cor) ---------- */
export async function addVariant(fd: FormData) {
  const { user } = await requireStaff(["operations"]);
  const pid = uuid.safeParse(fd.get("product_id"));
  const v = z.object({
    size: z.string().trim().min(1).max(12), color: z.string().trim().min(1).max(30),
    stock: z.coerce.number().int().min(0).max(100000), alert: z.coerce.number().int().min(0).max(1000),
  }).safeParse({ size: fd.get("size"), color: fd.get("color"), stock: fd.get("stock") || 0, alert: fd.get("alert") || 3 });
  if (!pid.success) redirect("/admin/produtos?erro=dados");
  const back = `/admin/produtos/${pid.data}`;
  if (!v.success) redirect(`${back}?erro=variante`);
  const a = adminClient();
  const { data: prod } = await a.from("products").select("code").eq("id", pid.data).maybeSingle();
  if (!prod) redirect("/admin/produtos?erro=dados");
  const sku = `${prod.code}-${slugify(v.data.size)}-${slugify(v.data.color)}`.toUpperCase().slice(0, 60);
  const { data, error } = await a.from("product_variants")
    .insert({ product_id: pid.data, size: v.data.size, color: v.data.color, sku, low_stock_alert: v.data.alert, stock_on_hand: 0 })
    .select("id").single();
  if (error || !data) redirect(`${back}?erro=${error?.code === "23505" ? "variante-duplicada" : "salvar"}`);
  if (v.data.stock > 0) await a.rpc("apply_stock_movement", { p_variant: data.id, p_kind: "entry", p_qty: v.data.stock, p_reason: "estoque inicial", p_user: user.id });
  await audit(user.id, "variant.create", "product_variants", data.id, { sku });
  revalidatePath(back);
  redirect(`${back}?ok=1`);
}

export async function updateVariant(fd: FormData) {
  const { user } = await requireStaff(["operations"]);
  const vid = uuid.safeParse(fd.get("variant_id"));
  const pid = uuid.safeParse(fd.get("product_id"));
  const alert = z.coerce.number().int().min(0).max(1000).safeParse(fd.get("alert") || 0);
  if (!vid.success || !pid.success || !alert.success) redirect("/admin/produtos?erro=dados");
  const { error } = await adminClient().from("product_variants").update({ low_stock_alert: alert.data, active: fd.get("active") === "on" }).eq("id", vid.data);
  await audit(user.id, "variant.update", "product_variants", vid.data);
  revalidatePath(`/admin/produtos/${pid.data}`);
  redirect(`/admin/produtos/${pid.data}?${error ? "erro=salvar" : "ok=1"}`);
}

export async function deleteVariant(fd: FormData) {
  const { user } = await requireStaff(["operations"]);
  const vid = uuid.safeParse(fd.get("variant_id"));
  const pid = uuid.safeParse(fd.get("product_id"));
  if (!vid.success || !pid.success) redirect("/admin/produtos?erro=dados");
  const a = adminClient();
  const { error } = await a.from("product_variants").delete().eq("id", vid.data);
  let msg = "ok=1";
  if (error) {                                           // tem histórico: desativa em vez de apagar
    await a.from("product_variants").update({ active: false }).eq("id", vid.data);
    msg = "erro=variante-desativada";
  }
  await audit(user.id, "variant.delete", "product_variants", vid.data, { desativada: !!error });
  revalidatePath(`/admin/produtos/${pid.data}`);
  redirect(`/admin/produtos/${pid.data}?${msg}`);
}

/* ---------- fotos ---------- */
const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export async function createUploadUrl(productId: string, fileName: string, contentType: string) {
  await requireStaff(["operations"]);
  if (!uuid.safeParse(productId).success || !EXT[contentType]) return { error: "tipo" } as const;
  const path = `products/${productId}/${crypto.randomUUID()}.${EXT[contentType]}`;
  const { data, error } = await adminClient().storage.from("products").createSignedUploadUrl(path);
  if (error || !data) return { error: "url" } as const;
  return { path, token: data.token } as const;
}

export async function registerImage(productId: string, path: string) {
  const { user } = await requireStaff(["operations"]);
  if (!uuid.safeParse(productId).success || !path.startsWith(`products/${productId}/`)) return { ok: false } as const;
  const a = adminClient();
  const url = a.storage.from("products").getPublicUrl(path).data.publicUrl;
  const { count } = await a.from("product_images").select("*", { count: "exact", head: true }).eq("product_id", productId);
  const { error } = await a.from("product_images").insert({ product_id: productId, url, position: count ?? 0 });
  if (error) return { ok: false } as const;
  await audit(user.id, "image.add", "product_images", undefined, { productId });
  revalidatePath(`/admin/produtos/${productId}`);
  return { ok: true } as const;
}

export async function moveImage(fd: FormData) {
  await requireStaff(["operations"]);
  const iid = uuid.safeParse(fd.get("image_id"));
  const pid = uuid.safeParse(fd.get("product_id"));
  const dir = fd.get("dir") === "up" ? -1 : 1;
  if (!iid.success || !pid.success) redirect("/admin/produtos?erro=dados");
  const a = adminClient();
  const { data } = await a.from("product_images").select("id,position").eq("product_id", pid.data).order("position").order("id");
  const list = data ?? [];
  const i = list.findIndex((x) => x.id === iid.data);
  const j = i + dir;
  if (i >= 0 && j >= 0 && j < list.length) {
    const reordered = list.slice();
    [reordered[i], reordered[j]] = [reordered[j], reordered[i]];
    await Promise.all(reordered.map((x, pos) => a.from("product_images").update({ position: pos }).eq("id", x.id)));
  }
  revalidatePath(`/admin/produtos/${pid.data}`);
  redirect(`/admin/produtos/${pid.data}`);
}

export async function updateImageAlt(fd: FormData) {
  await requireStaff(["operations"]);
  const iid = uuid.safeParse(fd.get("image_id"));
  const pid = uuid.safeParse(fd.get("product_id"));
  const alt = String(fd.get("alt") ?? "").trim().slice(0, 160);
  if (!iid.success || !pid.success) redirect("/admin/produtos?erro=dados");
  await adminClient().from("product_images").update({ alt: alt || null }).eq("id", iid.data);
  revalidatePath(`/admin/produtos/${pid.data}`);
  redirect(`/admin/produtos/${pid.data}?ok=1`);
}

export async function deleteImage(fd: FormData) {
  const { user } = await requireStaff(["operations"]);
  const iid = uuid.safeParse(fd.get("image_id"));
  const pid = uuid.safeParse(fd.get("product_id"));
  if (!iid.success || !pid.success) redirect("/admin/produtos?erro=dados");
  const a = adminClient();
  const { data } = await a.from("product_images").select("url").eq("id", iid.data).maybeSingle();
  await a.from("product_images").delete().eq("id", iid.data);
  const marker = "/object/public/products/";
  const at = data?.url?.indexOf(marker) ?? -1;
  if (data?.url && at >= 0) await a.storage.from("products").remove([decodeURIComponent(data.url.slice(at + marker.length))]);
  await audit(user.id, "image.delete", "product_images", iid.data);
  revalidatePath(`/admin/produtos/${pid.data}`);
  redirect(`/admin/produtos/${pid.data}?ok=1`);
}
