import Soon from "@/components/Soon";

export default function Page() {
  return (
    <div className="pub">
      <p className="mono"><a href="/">← ARCANO</a></p>
      <Soon title="Entrar" phase={2} items={["Login, cadastro e recuperação de senha","Verificação de e-mail"]} />
    </div>
  );
}
