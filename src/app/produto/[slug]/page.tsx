import Soon from "@/components/Soon";

export default function Page() {
  return (
    <div className="pub">
      <p className="mono"><a href="/">← ARCANO</a></p>
      <Soon title="Produto" phase={2} items={["Galeria, preço, tamanhos, cores e guia de medidas", "Disponibilidade em estoque e adicionar ao carrinho"]} />
    </div>
  );
}
