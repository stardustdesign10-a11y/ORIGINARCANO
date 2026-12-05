import { NextResponse } from "next/server";
import { z } from "zod";
import { adminClient } from "@/lib/supabase/admin";
import { sendWelcome } from "@/lib/email";

const schema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  consent: z.literal(true),
  website: z.string().max(0).optional(), // campo-armadilha para robôs
});

// Limite simples por instância. Em produção, reforce com uma regra de
// "Rate limiting" no painel da Cloudflare para /api/subscribe.
const hits = new Map<string, { n: number; t: number }>();

export async function POST(req: Request) {
  const ip = req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for") ?? "desconhecido";
  const now = Date.now();
  const h = hits.get(ip);
  if (h && now - h.t < 10 * 60_000) {
    if (h.n >= 5) return NextResponse.json({ error: "Muitas tentativas. Tente mais tarde." }, { status: 429 });
    h.n++;
  } else {
    hits.set(ip, { n: 1, t: now });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Requisição inválida." }, { status: 400 });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Dados inválidos." }, { status: 400 });

  const { error } = await adminClient()
    .from("subscribers")
    .insert({ email: parsed.data.email, consent: true, source: "prelaunch" });

  if (error) {
    if (error.code === "23505") return NextResponse.json({ ok: true, already: true }); // já cadastrado
    console.error("erro ao cadastrar inscrito", error.code);
    return NextResponse.json({ error: "Não foi possível cadastrar agora." }, { status: 500 });
  }

  try {
    await sendWelcome(parsed.data.email);
  } catch (e) {
    console.error("e-mail de boas-vindas falhou", e);
  }
  return NextResponse.json({ ok: true });
}
