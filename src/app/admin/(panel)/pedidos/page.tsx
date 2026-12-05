import { requireStaff } from "@/lib/auth";
import Soon from "@/components/Soon";

export default async function Page() {
  await requireStaff(["operations"]);
  return <Soon title="Pedidos" phase={2} items={["Busca e filtros","Mudança de status com histórico","Detalhes de entrega"]} />;
}
