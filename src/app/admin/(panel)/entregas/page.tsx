import { requireStaff } from "@/lib/auth";
import Soon from "@/components/Soon";

export default async function Page() {
  await requireStaff(["operations"]);
  return <Soon title="Entregas" phase={3} items={["Transportadora e código de rastreamento","Pedidos aguardando envio, enviados e entregues"]} />;
}
