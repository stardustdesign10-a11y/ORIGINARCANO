import Soon from "@/components/Soon";

export default function Page() {
  return (
    <div className="pub">
      <p className="mono"><a href="/">← ARCANO</a></p>
      <Soon title="Finalizar compra" phase={2} items={["Identificação, endereço, entrega, pagamento e confirmação"]} />
    </div>
  );
}
