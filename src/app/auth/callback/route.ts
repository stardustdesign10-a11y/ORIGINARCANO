import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { ensureProfile, safeNext } from "@/lib/account";
import { mergeCartOnLogin } from "@/lib/cart-sync";

/** Destino dos links de e-mail (confirmar cadastro e recuperar senha). */
export async function GET(req: NextRequest) {
  const { searchParams, origin } = req.nextUrl;
  const code = searchParams.get("code");
  const next = safeNext(searchParams.get("next"));

  if (code) {
    const sb = await createClient();
    const { error } = await sb.auth.exchangeCodeForSession(code);
    if (!error) {
      const {
        data: { user },
      } = await sb.auth.getUser();
      if (user) {
        await ensureProfile(sb, user);
        await mergeCartOnLogin();
      }
      return NextResponse.redirect(new URL(next, origin));
    }
  }
  return NextResponse.redirect(new URL("/entrar?erro=link", origin));
}
