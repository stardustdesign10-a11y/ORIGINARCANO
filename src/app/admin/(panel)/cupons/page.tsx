import { requireStaff } from "@/lib/auth";
import Soon from "@/components/Soon";

export default async function Page() {
  await requireStaff(["marketing"]);
  return <Soon title="Cupons" phase={3} items={["Percentual ou valor fixo","Validade, limite de uso e valor mínimo","Restrição a produtos ou coleções"]} />;
}
