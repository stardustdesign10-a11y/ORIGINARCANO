import { requireStaff } from "@/lib/auth";
import Soon from "@/components/Soon";

export default async function Page() {
  await requireStaff([]);
  return <Soon title="Configurações" phase={2} items={["Dados da loja e fiscais","Gateway de pagamento e frete","E-mail e políticas"]} />;
}
