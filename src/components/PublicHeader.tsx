import { cookies } from "next/headers";
import { readCart } from "@/lib/cart";

export default async function PublicHeader() {
  const lines = await readCart();
  const count = lines.reduce((n, l) => n + l.q, 0);
  // Só um aviso visual (a proteção real das páginas da conta é feita no servidor).
  const logged = (await cookies()).getAll().some((c) => /^sb-.+-auth-token/.test(c.name));
  return (
    <header className="shead">
      <a className="brand" href="/">ARCANO</a>
      <nav className="mono">
        <a href="/colecoes">Coleções</a>
        <a href="/loja">Peças</a>
        <a href={logged ? "/conta" : "/entrar"}>{logged ? "Minha conta" : "Entrar"}</a>
        <a href="/carrinho">Carrinho{count > 0 ? ` (${count})` : ""}</a>
      </nav>
    </header>
  );
}
