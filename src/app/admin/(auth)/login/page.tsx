import { signIn } from "../../actions";

const ERROS: Record<string, string> = {
  credenciais: "E-mail ou senha incorretos.",
  "sem-acesso": "Esta conta não tem acesso ao painel.",
};

export default async function Login({ searchParams }: { searchParams: Promise<{ erro?: string; next?: string }> }) {
  const sp = await searchParams;
  return (
    <div className="center">
      <form className="box" action={signIn}>
        <p className="mono">ARCANO · Painel</p>
        <h1>Entrar</h1>
        {sp.erro && <p className="msg">{ERROS[sp.erro] ?? "Não foi possível entrar."}</p>}
        <input type="hidden" name="next" value={sp.next ?? "/admin"} />
        <label><span className="mono">E-mail</span><input name="email" type="email" autoComplete="username" required /></label>
        <label><span className="mono">Senha</span><input name="password" type="password" autoComplete="current-password" required /></label>
        <button className="btn" type="submit">Entrar</button>
      </form>
    </div>
  );
}
