import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

type Sb = Awaited<ReturnType<typeof createClient>>;

/** Aceita só caminhos internos (evita redirecionar o cliente para outro site). */
export function safeNext(v: unknown, fallback = "/conta") {
  const s = String(v ?? "");
  return s.startsWith("/") && !s.startsWith("//") && !s.startsWith("/\\") ? s : fallback;
}

/** Garante a linha do cliente em "profiles" (não há gatilho no banco). */
export async function ensureProfile(sb: Sb, user: { id: string; user_metadata?: any }) {
  const name = typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name.slice(0, 120) : null;
  const { error } = await sb.from("profiles").upsert({ id: user.id, full_name: name }, { onConflict: "id", ignoreDuplicates: true });
  if (error) console.error("perfil: falha ao criar", error.message);
}

export async function requireCustomer(next = "/conta") {
  const sb = await createClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) redirect(`/entrar?next=${encodeURIComponent(next)}`);
  return { sb, user };
}
