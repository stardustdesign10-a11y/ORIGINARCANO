import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

function redirectTo(req: NextRequest, path: string, from: NextResponse) {
  const url = req.nextUrl.clone();
  url.pathname = path;
  url.search = "";
  if (path === "/admin/login" || path === "/entrar") url.searchParams.set("next", req.nextUrl.pathname);
  const res = NextResponse.redirect(url);
  from.cookies.getAll().forEach((c) => res.cookies.set(c));
  return res;
}

export async function middleware(req: NextRequest) {
  const { response, user } = await updateSession(req);
  const p = req.nextUrl.pathname;

  if (p.startsWith("/admin") && p !== "/admin/login" && !user) return redirectTo(req, "/admin/login", response);
  if ((p.startsWith("/conta") || p.startsWith("/checkout")) && !user) return redirectTo(req, "/entrar", response);
  return response;
}

// A página inicial (/) é estática e fica de fora. As páginas da loja passam aqui só para renovar a sessão de quem está logado.
export const config = {
  matcher: ["/admin/:path*", "/conta/:path*", "/checkout/:path*", "/entrar", "/cadastro", "/carrinho", "/loja", "/colecoes/:path*", "/produto/:path*"],
};
