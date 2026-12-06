import { NextResponse } from "next/server";
import { z } from "zod";
import { adminClient } from "@/lib/supabase/admin";
import { sendWelcome } from "@/lib/email";

const schema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  consent: z.literal(true),
  website: z.string().max(120).optional(),
});

const hits = new Map<string, { n: number; t: number }>();
const WINDOW_MS = 10 * 60_000;
const MAX_HITS = 5;
const MAX_TRACKED_IPS = 5_000;

export async function POST(req: Request) {
  if (!req.headers.get("content-type")?.toLowerCase().includes("application/json")) {
    return NextResponse.json({ error: "Tipo de conteúdo inválido." }, { status: 415 });
  }

  const contentLength = Number(req.headers.get("content-length") ?? 0);
  if (contentLength > 1024) return NextResponse.json({ error: "Requisição muito grande." }, { status: 413 });

  const ip = req.headers.get("cf-connecting-ip")?.trim() || "desconhecido";
  const now = Date.now();
  const h = hits.get(ip);
  if (h && now - h.t < WINDOW_MS) {
    if (h.n >= MAX_HITS) return NextResponse.json({ error: "Muitas tentativas. Tente mais tarde." }, { status: 429 });
    h.n++;
    hits.delete(ip);
    hits.set(ip, h);
  } else {
    if (h) hits.delete(ip);
    if (hits.size >= MAX_TRACKED_IPS) {
      const oldest = hits.keys().next().value;
      if (oldest) hits.delete(oldest);
    }
    hits.set(ip, { n: 1, t: now });
  }

  let body: unknown;
  try {
    const raw = await req.text();
    if (new TextEncoder().encode(raw).byteLength > 1024) {
      return NextResponse.json({ error: "Requisição muito grande." }, { status: 413 });
    }
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Requisição inválida." }, { status: 400 });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Dados inválidos." }, { status: 400 });
  if (parsed.data.website?.trim()) return NextResponse.json({ ok: true });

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
