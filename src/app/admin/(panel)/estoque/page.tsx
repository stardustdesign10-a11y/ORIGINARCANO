import { requireStaff } from "@/lib/auth";
import Soon from "@/components/Soon";

export default async function Page() {
  await requireStaff(["operations"]);
  return <Soon title="Estoque" phase={2} items={["Entradas, saídas e ajustes por tamanho e cor","Histórico de movimentações","Alerta de estoque baixo"]} />;
}
