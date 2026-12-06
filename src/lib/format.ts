export const slugify = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);

/** "199,90" ou "1.299,90" -> centavos. Vazio -> null. Inválido -> undefined. */
export function parseMoney(v: FormDataEntryValue | null): number | null | undefined {
  const s = String(v ?? "").replace(/[R$\s]/g, "");
  if (!s) return null;
  const n = Number(s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : s);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : undefined;
}

export const formatBRL = (cents: number | null | undefined) =>
  cents == null ? "-" : new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(cents / 100);

export const centsToInput = (cents: number | null | undefined) => (cents == null ? "" : (cents / 100).toFixed(2).replace(".", ","));

/** O Brasil não tem horário de verão: horário de Brasília = UTC-3. */
export const isoToBrtInput = (iso: string | null | undefined) => (iso ? new Date(Date.parse(iso) - 3 * 3600e3).toISOString().slice(0, 16) : "");
export const brtInputToIso = (v: string) => (v ? new Date(`${v}:00-03:00`).toISOString() : null);
