import type { Metadata } from "next";
import PublicHeader from "@/components/PublicHeader";
import { requireCustomer } from "@/lib/account";
import { changePassword } from "../actions";

export const metadata: Metadata = { title: "Trocar senha", robots: { index: false } };

const ERROS: Record<string, string> = {
  dados: "A senha precisa ter de 8 a 72 caracteres.",
  senhas: "As senhas não são iguais.",
  falha: "Não foi possível trocar a senha. Se você veio de um link de e-mail, peça um novo link em Recuperar senha.",
};

export default async function Page({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const sp = await searchParams;
  await requireCustomer("/conta/senha");
  return (
    <>
      <PublicHeader />
      <main className="shop narrow">
        <p className="mono"><a href="/conta">← Minha conta</a></p>
        <h1>Trocar senha</h1>
        {sp.erro && <p className="msg">{ERROS[sp.erro] ?? "Não foi possível trocar a senha."}</p>}
        <form action={changePassword}>
          <label><span className="mono">Nova senha (mínimo de 8 caracteres)</span><input name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={72} /></label>
          <label><span className="mono">Repita a nova senha</span><input name="password2" type="password" autoComplete="new-password" required minLength={8} maxLength={72} /></label>
          <button className="btn" type="submit">Salvar nova senha</button>
        </form>
      </main>
    </>
  );
}
