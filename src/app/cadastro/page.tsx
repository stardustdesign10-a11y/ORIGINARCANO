import type { Metadata } from "next";
import PublicHeader from "@/components/PublicHeader";
import { signUpCustomer } from "../entrar/actions";

export const metadata: Metadata = { title: "Criar conta", robots: { index: false } };

const ERROS: Record<string, string> = {
  dados: "Confira o nome, o e-mail e a senha (mínimo de 8 caracteres).",
  aceite: "Para criar a conta, aceite os Termos e a Política de Privacidade.",
  senhas: "As senhas não são iguais.",
  limite: "Muitas tentativas agora. Aguarde alguns minutos e tente de novo.",
  cadastro: "Não foi possível criar a conta. Tente novamente.",
};

export default async function Page({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const sp = await searchParams;
  return (
    <>
      <PublicHeader />
      <main className="shop narrow">
        <p className="mono">ARCANO</p>
        <h1>Criar conta</h1>
        {sp.erro && <p className="msg">{ERROS[sp.erro] ?? "Não foi possível criar a conta."}</p>}
        <form action={signUpCustomer}>
          <label><span className="mono">Nome completo</span><input name="name" autoComplete="name" required minLength={2} maxLength={120} /></label>
          <label><span className="mono">E-mail</span><input name="email" type="email" autoComplete="email" required /></label>
          <label><span className="mono">Senha (mínimo de 8 caracteres)</span><input name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={72} /></label>
          <label><span className="mono">Repita a senha</span><input name="password2" type="password" autoComplete="new-password" required minLength={8} maxLength={72} /></label>
          <label>
            <input type="checkbox" name="aceite" required style={{ width: "auto" }} />{" "}
            Li e aceito os <a href="/termos">Termos</a> e a <a href="/privacidade">Política de Privacidade</a>.
          </label>
          <button className="btn" type="submit">Criar conta</button>
        </form>
        <p>Já tem conta? <a href="/entrar">Entrar</a></p>
      </main>
    </>
  );
}
