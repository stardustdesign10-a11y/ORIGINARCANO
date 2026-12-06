"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { ensureProfile, safeNext } from "@/lib/account";
import { mergeCartOnLogin } from "@/lib/cart-sync";
import { writeCart } from "@/lib/cart";
import { siteOrigin } from "@/lib/origin";

export async function signInCustomer(fd: FormData) {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  const next = safeNext(fd.get("next"));
  const q = `next=${encodeURIComponent(next)}`;
  if (!email || !password) redirect(`/entrar?erro=credenciais&${q}`);

  const sb = await createClient();
  const { error } = await sb.auth.signInWithPassword({ email, password });
  if (error) redirect(`/entrar?erro=${error.code === "email_not_confirmed" ? "confirmar" : "credenciais"}&${q}`);

  const {
    data: { user },
  } = await sb.auth.getUser();
  if (user) await ensureProfile(sb, user);
  await mergeCartOnLogin();
  redirect(next);
}

const signUpSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email().max(200),
  password: z.string().min(8).max(72),
});

export async function signUpCustomer(fd: FormData) {
  const p = signUpSchema.safeParse({ name: fd.get("name"), email: fd.get("email"), password: fd.get("password") });
  if (!p.success) redirect("/cadastro?erro=dados");
  if (fd.get("aceite") !== "on") redirect("/cadastro?erro=aceite");
  if (fd.get("password") !== fd.get("password2")) redirect("/cadastro?erro=senhas");

  const sb = await createClient();
  const origin = await siteOrigin();
  const { data, error } = await sb.auth.signUp({
    email: p.data.email,
    password: p.data.password,
    options: { data: { full_name: p.data.name, terms_accepted_at: new Date().toISOString() }, emailRedirectTo: `${origin}/auth/callback?next=/conta` },
  });
  if (error) redirect(`/cadastro?erro=${error.status === 429 || error.code === "over_email_send_rate_limit" ? "limite" : "cadastro"}`);

  if (data.session && data.user) {
    // Confirmação de e-mail desligada no Supabase: já entra.
    await ensureProfile(sb, data.user);
    await mergeCartOnLogin();
    redirect("/conta");
  }
  redirect("/entrar?ok=confirme");
}

export async function requestReset(fd: FormData) {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  if (email.includes("@") && email.length <= 200) {
    const sb = await createClient();
    const origin = await siteOrigin();
    // Resposta igual exista a conta ou não (não revela quem é cliente).
    await sb.auth.resetPasswordForEmail(email, { redirectTo: `${origin}/auth/callback?next=/conta/senha` });
  }
  redirect("/recuperar-senha?ok=1");
}

export async function signOutCustomer() {
  const sb = await createClient();
  await sb.auth.signOut();
  await writeCart([]); // computador compartilhado: não deixa o carrinho para o próximo visitante
  redirect("/entrar?ok=saiu");
}
