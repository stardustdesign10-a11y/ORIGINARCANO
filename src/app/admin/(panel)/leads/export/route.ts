import { requireStaff } from "@/lib/auth";
import { adminClient } from "@/lib/supabase/admin";
import { audit } from "@/lib/audit";

// Evita "injeção de fórmula" quando o CSV é aberto no Excel.
const safe = (v: string) => (/^[=+\-@]/.test(v) ? `'${v}` : v);

export async function GET() {
  const { user } = await requireStaff(["marketing"]);
  const { data } = await adminClient()
    .from("subscribers")
    .select("email,source,consent_at,unsubscribed_at")
    .order("created_at", { ascending: false })
    .limit(20000);

  const lines = ["email,origem,consentimento_em,saiu_em"];
  for (const r of data ?? []) {
    lines.push([safe(r.email), r.source ?? "", r.consent_at ?? "", r.unsubscribed_at ?? ""].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","));
  }
  await audit(user.id, "subscribers.export", "subscribers", undefined, { linhas: lines.length - 1 });
  return new Response("\uFEFF" + lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="arcano-lista-de-espera.csv"',
      "Cache-Control": "no-store",
    },
  });
}
