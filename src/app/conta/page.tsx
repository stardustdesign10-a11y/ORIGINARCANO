import Soon from "@/components/Soon";

export default function Page() {
  return (
    <div className="pub">
      <p className="mono"><a href="/">← ARCANO</a></p>
      <Soon title="Minha conta" phase={2} items={["Meus dados e endereços","Pedidos e acompanhamento de entrega","Favoritos","Atendimento"]} />
    </div>
  );
}
