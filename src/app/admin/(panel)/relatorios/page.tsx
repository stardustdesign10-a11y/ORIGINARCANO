import { requireStaff } from "@/lib/auth";
import Soon from "@/components/Soon";

export default async function Page() {
  await requireStaff(["finance"]);
  return <Soon title="Relatórios" phase={3} items={["Faturamento, vendas e mais vendidos","Exportação em Excel e PDF"]} />;
}
