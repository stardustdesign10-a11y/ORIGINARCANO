import type { Metadata } from "next";
import PublicHeader from "@/components/PublicHeader";
import { safeNext } from "@/lib/account";
import { signInCustomer } from "./actions";

export const metadata: Metadata = { title: "Entrar", robots: { index: false } };

const ERROS: Record<string, string> = {
  credenciais: "E-mail ou senha incorretos.",
  confirmar: "Confirme seu e-mail pelo link que enviamos antes de entrar.",
  link: "Link inválido ou expirado. Se você acabou de confirmar o e-mail, tente entrar com a sua senha.",
};
const OKS: Record<string, string> = {
  confirme: "Enviamos um link de confirmação para o seu e-mail. Clique nele e depois entre aqui.",
  saiu: "Você saiu da sua conta.",
};

export default async function Page({ searchParams }: { searchParams: Promise<{ erro?: string; ok?: string; next?: string }> }) {
  const sp = await searchParams;
  const next = safeNext(sp.next);
  return (
    <>
      <PublicHeader />
      <main className="shop narrow">
        <p className="mono">ARCANO</p>
        <h1>Entrar</h1>
        {sp.ok && OKS[sp.ok] && <p className="msg">{OKS[sp.ok]}</p>}
        {sp.erro && <p className="msg">{ERROS[sp.erro] ?? "Não foi possível entrar."}</p>}
        <form action={signInCustomer}>
          <input type="hidden" name="next" value={next} />
          <label><span className="mono">E-mail</span><input name="email" type="email" autoComplete="username" required /></label>
          <label><span className="mono">Senha</span><input name="password" type="password" autoComplete="current-password" required /></label>
          <button className="btn" type="submit">Entrar</button>
        </form>
        <p><a href="/recuperar-senha">Esqueci minha senha</a></p>
        <p>Ainda não tem conta? <a href="/cadastro">Criar conta</a></p>
      </main>
    </>
  );
}
