import Soon from "@/components/Soon";

export default function Page() {
  return (
    <div className="pub">
      <p className="mono"><a href="/">← ARCANO</a></p>
      <Soon title="Carrinho" phase={2} items={["Produtos, quantidades, cupom e frete"]} />
    </div>
  );
}
