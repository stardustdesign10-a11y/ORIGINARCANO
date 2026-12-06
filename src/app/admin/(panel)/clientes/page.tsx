import { requireStaff } from "@/lib/auth";
import Soon from "@/components/Soon";

export default async function Page() {
  await requireStaff(["operations"]);
  return <Soon title="Clientes" phase={2} items={["Consulta e histórico de compras","Clientes recorrentes"]} />;
}
