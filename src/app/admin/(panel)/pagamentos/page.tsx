import { requireStaff } from "@/lib/auth";
import Soon from "@/components/Soon";

export default async function Page() {
  await requireStaff(["finance"]);
  return <Soon title="Pagamentos" phase={3} items={["Aprovados, pendentes, recusados e reembolsos","Histórico de transações"]} />;
}
