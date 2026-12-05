import Soon from "@/components/Soon";

export default function Page() {
  return (
    <div className="pub">
      <p className="mono"><a href="/">← ARCANO</a></p>
      <Soon title="Criar conta" phase={2} items={["Dados pessoais e endereços"]} />
    </div>
  );
}
