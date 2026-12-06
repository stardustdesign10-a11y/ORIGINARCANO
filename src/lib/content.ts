import { adminClient } from "@/lib/supabase/admin";

export type ContentField = { key: string; label: string; hint: string; max: number; kind: "text" | "url" | "email" | "datetime" };

/** Campos de conteúdo que o marketing edita no painel, sem mexer no código. */
export const CONTENT_FIELDS: ContentField[] = [
  { key: "banner_text", label: "Banner de aviso", hint: "Texto opcional exibido no topo da página inicial.", max: 180, kind: "text" },
  { key: "tagline", label: "Frase institucional", hint: "Aparece abaixo de IS COMING na abertura.", max: 120, kind: "text" },
  { key: "email", label: "E-mail de atendimento", hint: "Mostrado na seção de contato.", max: 120, kind: "email" },
  { key: "instagram", label: "Link do Instagram", hint: "Ex.: https://instagram.com/arcano", max: 200, kind: "url" },
  { key: "whatsapp", label: "Link do WhatsApp", hint: "Ex.: https://wa.me/5561999999999", max: 200, kind: "url" },
  { key: "launch_at", label: "Data do lançamento (opcional)", hint: "Reservado para a contagem regressiva.", max: 40, kind: "datetime" },
];

export async function getContent(): Promise<Record<string, string>> {
  const { data } = await adminClient().from("site_content").select("key,value");
  const out: Record<string, string> = {};
  for (const row of data ?? []) {
    if (CONTENT_FIELDS.some((f) => f.key === row.key) && typeof row.value === "string") out[row.key] = row.value;
  }
  return out;
}
