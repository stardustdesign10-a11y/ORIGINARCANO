import { requireStaff } from "@/lib/auth";
import Flash from "@/components/Flash";
import { centsToInput } from "@/lib/format";
import { getShippingConfig } from "@/lib/shipping";
import { paymentsSimulated, storeOpen } from "@/lib/checkout";
import { saveShipping } from "./actions";

export default async function Page({ searchParams }: { searchParams: Promise<{ ok?: string; erro?: string }> }) {
  await requireStaff([]);
  const sp = await searchParams;
  const cfg = await getShippingConfig();
  return (
    <>
      <p className="mono">Administrador</p>
      <h1>Configurações</h1>
      <Flash ok={sp.ok} erro={sp.erro} map={{ dados: "Confira os valores (ex.: 25,00)." }} />
      <section className="acct">
        <h2>Frete (provisório)</h2>
        <p>Valor fixo até o provedor de frete ser integrado.</p>
        <form action={saveShipping} style={{ maxWidth: 420 }}>
          <label><span className="mono">Valor do frete (R$)</span><input name="flat" defaultValue={centsToInput(cfg.flat_cents)} required /></label>
          <label><span className="mono">Frete grátis a partir de (R$, vazio = nunca)</span><input name="free_over" defaultValue={centsToInput(cfg.free_over_cents)} /></label>
          <button className="btn" type="submit">Salvar</button>
        </form>
      </section>
      <section className="acct">
        <h2>Estado da loja</h2>
        <p className="mono">Finalização de compra: {storeOpen() ? "ABERTA" : "fechada"} (variável STORE_OPEN)</p>
        <p className="mono">Pagamento simulado: {paymentsSimulated() ? "LIGADO (só para testes)" : "desligado"} (variável PAYMENTS_SIMULATED)</p>
        <p><small>Essas duas variáveis são definidas na Cloudflare (Variables), não aqui.</small></p>
      </section>
    </>
  );
}
