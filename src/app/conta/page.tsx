import type { Metadata } from "next";
import PublicHeader from "@/components/PublicHeader";
import Flash from "@/components/Flash";
import { ensureProfile, requireCustomer } from "@/lib/account";
import { signOutCustomer } from "../entrar/actions";
import { addAddress, deleteAddress, saveProfile, setDefaultAddress } from "./actions";

export const metadata: Metadata = { title: "Minha conta", robots: { index: false } };

const ERROS: Record<string, string> = {
  dados: "Confira o nome e o telefone (com DDD).",
  endereco: "Confira os dados do endereço. O CEP precisa ter 8 números e o estado 2 letras (ex.: DF).",
  limite: "Você já tem 5 endereços. Exclua um para cadastrar outro.",
};

export default async function Page({ searchParams }: { searchParams: Promise<{ ok?: string; erro?: string }> }) {
  const sp = await searchParams;
  const { sb, user } = await requireCustomer("/conta");
  await ensureProfile(sb, user);
  const [{ data: profile }, { data: addrs }] = await Promise.all([
    sb.from("profiles").select("full_name,phone").eq("id", user.id).maybeSingle(),
    sb.from("addresses").select("*").eq("user_id", user.id).order("is_default", { ascending: false }).order("created_at"),
  ]);

  return (
    <>
      <PublicHeader />
      <main className="shop narrow">
        <p className="mono">ARCANO</p>
        <h1>Minha conta</h1>
        <Flash ok={sp.ok} erro={sp.erro} map={ERROS} />

        <section className="acct">
          <h2>Meus dados</h2>
          <form action={saveProfile}>
            <label><span className="mono">E-mail</span><input value={user.email ?? ""} readOnly aria-readonly="true" /></label>
            <label><span className="mono">Nome completo</span><input name="name" defaultValue={profile?.full_name ?? ""} required minLength={2} maxLength={120} /></label>
            <label><span className="mono">Telefone (com DDD)</span><input name="phone" type="tel" inputMode="tel" defaultValue={profile?.phone ?? ""} placeholder="61999999999" /></label>
            <button className="btn" type="submit">Salvar dados</button>
          </form>
        </section>

        <section className="acct">
          <h2>Endereços</h2>
          {(addrs ?? []).length === 0 && <p>Você ainda não cadastrou endereços.</p>}
          {(addrs ?? []).map((a: any) => (
            <div className="addr" key={a.id}>
              <p>
                <b>{a.label || a.recipient}</b>{a.is_default && <span className="mono"> · padrão</span>}<br />
                {a.recipient}<br />
                {a.street}, {a.number}{a.complement ? ` - ${a.complement}` : ""}<br />
                {a.district} · {a.city}/{a.state} · CEP {String(a.zip_code).replace(/^(\d{5})(\d{3})$/, "$1-$2")}
              </p>
              <div className="row" style={{ margin: 0 }}>
                {!a.is_default && (
                  <form action={setDefaultAddress}><input type="hidden" name="id" value={a.id} /><button className="btn o" type="submit">Tornar padrão</button></form>
                )}
                <form action={deleteAddress}><input type="hidden" name="id" value={a.id} /><button className="btn o" type="submit">Excluir</button></form>
              </div>
            </div>
          ))}
          <h2 style={{ fontSize: 22, marginTop: 24 }}>Novo endereço</h2>
          <form action={addAddress}>
            <label><span className="mono">Identificação (opcional, ex.: Casa)</span><input name="label" maxLength={30} /></label>
            <label><span className="mono">Quem recebe</span><input name="recipient" defaultValue={profile?.full_name ?? ""} required maxLength={120} /></label>
            <label><span className="mono">CEP</span><input name="zip_code" inputMode="numeric" required placeholder="70000-000" maxLength={9} /></label>
            <label><span className="mono">Rua</span><input name="street" required maxLength={120} /></label>
            <div className="row">
              <label style={{ flex: "0 0 120px" }}><span className="mono">Número</span><input name="number" required maxLength={10} /></label>
              <label><span className="mono">Complemento</span><input name="complement" maxLength={60} /></label>
            </div>
            <label><span className="mono">Bairro</span><input name="district" required maxLength={80} /></label>
            <div className="row">
              <label><span className="mono">Cidade</span><input name="city" required maxLength={80} /></label>
              <label style={{ flex: "0 0 90px" }}><span className="mono">UF</span><input name="state" required maxLength={2} placeholder="DF" /></label>
            </div>
            <label><input type="checkbox" name="is_default" style={{ width: "auto" }} /> Usar como endereço padrão</label>
            <button className="btn" type="submit">Salvar endereço</button>
          </form>
        </section>

        <section className="acct">
          <h2>Mais</h2>
          <p><a href="/conta/favoritos">Meus favoritos</a></p>
          <p><a href="/conta/senha">Trocar senha</a></p>
          <p><small>Seus pedidos aparecerão aqui quando a loja abrir.</small></p>
          <form action={signOutCustomer}><button className="btn o" type="submit">Sair da conta</button></form>
        </section>
      </main>
    </>
  );
}
