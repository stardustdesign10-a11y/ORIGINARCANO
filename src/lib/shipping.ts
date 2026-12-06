import { adminClient } from "@/lib/supabase/admin";

export type ShippingConfig = { flat_cents: number; free_over_cents: number | null };

/**
 * VALORES PROVISÓRIOS até o provedor de frete (ex.: Melhor Envio) ser escolhido.
 * O dono ajusta em /admin/configuracoes (chave "shipping" da tabela settings).
 */
export const DEFAULT_SHIPPING: ShippingConfig = { flat_cents: 2500, free_over_cents: 50000 };

export async function getShippingConfig(): Promise<ShippingConfig> {
  try {
    const { data } = await adminClient().from("settings").select("value").eq("key", "shipping").maybeSingle();
    const v: any = data?.value;
    if (v && Number.isInteger(v.flat_cents) && v.flat_cents >= 0) {
      return { flat_cents: v.flat_cents, free_over_cents: Number.isInteger(v.free_over_cents) ? v.free_over_cents : null };
    }
  } catch (e) {
    console.error("frete: usando valores padrão", e);
  }
  return DEFAULT_SHIPPING;
}

/** Frete sobre o valor dos produtos já com desconto. Tudo em centavos. */
export function quoteShipping(cfg: ShippingConfig, subtotalAfterDiscount: number) {
  const free = cfg.free_over_cents != null && subtotalAfterDiscount >= cfg.free_over_cents;
  return { method: "Entrega padrão", cents: free ? 0 : cfg.flat_cents };
}
