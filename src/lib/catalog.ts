import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

export type Img = { url: string; alt: string | null; position: number };

export const sortImages = (imgs: Img[] | null | undefined): Img[] =>
  [...(imgs ?? [])].sort((a, b) => a.position - b.position);

export const available = (v: { stock_on_hand: number; stock_reserved: number }) =>
  Math.max(0, v.stock_on_hand - v.stock_reserved);

export const unitPrice = (p: { price_cents: number; promo_price_cents: number | null }) =>
  p.promo_price_cents ?? p.price_cents;

const LIST =
  "id,name,slug,price_cents,promo_price_cents,images:product_images(url,alt,position),variants:product_variants(stock_on_hand,stock_reserved)";

/**
 * Filtros explícitos de publicação: se a equipe estiver logada, as permissões do banco
 * deixariam rascunhos aparecerem na loja pública.
 */
export async function listProducts(filter: { collectionId?: string; categoryId?: string } = {}) {
  const sb = await createClient();
  let q = sb
    .from("products")
    .select(LIST)
    .eq("status", "published")
    .eq("active", true)
    .order("created_at", { ascending: false })
    .limit(60);
  if (filter.collectionId) q = q.eq("collection_id", filter.collectionId);
  if (filter.categoryId) q = q.eq("category_id", filter.categoryId);
  const { data } = await q;
  return (data ?? []) as any[];
}

const visibleCollection = () =>
  `status.eq.published,and(status.eq.scheduled,launch_at.lte.${new Date().toISOString()})`;

export async function listCollections() {
  const sb = await createClient();
  const { data } = await sb
    .from("collections")
    .select("id,slug,name,description,cover_url")
    .or(visibleCollection())
    .order("created_at", { ascending: false });
  return (data ?? []) as any[];
}

export const getCollection = cache(async (slug: string) => {
  const sb = await createClient();
  const { data } = await sb
    .from("collections")
    .select("id,slug,name,description,cover_url")
    .eq("slug", slug)
    .or(visibleCollection())
    .maybeSingle();
  return data as any;
});

export async function listCategories() {
  const sb = await createClient();
  const { data } = await sb.from("categories").select("id,slug,name").eq("active", true).order("position");
  return (data ?? []) as any[];
}

export const getProduct = cache(async (slug: string) => {
  const sb = await createClient();
  const { data } = await sb
    .from("products")
    .select(
      "id,name,slug,description,composition,size_guide,price_cents,promo_price_cents,category:categories(name,slug),images:product_images(url,alt,position),variants:product_variants(id,size,color,stock_on_hand,stock_reserved,active)"
    )
    .eq("slug", slug)
    .eq("status", "published")
    .eq("active", true)
    .maybeSingle();
  return data as any;
});
