import { readCart } from "@/lib/cart";

export default async function PublicHeader() {
  const lines = await readCart();
  const count = lines.reduce((n, l) => n + l.q, 0);
  return (
    <header className="shead">
      <a className="brand" href="/">ARCANO</a>
      <nav className="mono">
        <a href="/colecoes">Coleções</a>
        <a href="/loja">Peças</a>
        <a href="/carrinho">Carrinho{count > 0 ? ` (${count})` : ""}</a>
      </nav>
    </header>
  );
}
