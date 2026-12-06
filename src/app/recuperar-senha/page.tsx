import type { Metadata } from "next";
import PublicHeader from "@/components/PublicHeader";
import { requestReset } from "../entrar/actions";

export const metadata: Metadata = { title: "Recuperar senha", robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  const sp = await searchParams;
  return (
    <>
      <PublicHeader />
      <main className="shop narrow">
        <p className="mono">ARCANO</p>
        <h1>Recuperar senha</h1>
        {sp.ok ? (
          <p className="msg">Se esse e-mail tiver conta, enviamos um link para criar uma nova senha. Abra o link neste mesmo navegador.</p>
        ) : (
          <form action={requestReset}>
            <label><span className="mono">E-mail da conta</span><input name="email" type="email" autoComplete="email" required /></label>
            <button className="btn" type="submit">Enviar link</button>
          </form>
        )}
        <p><a href="/entrar">← Voltar para entrar</a></p>
      </main>
    </>
  );
}
