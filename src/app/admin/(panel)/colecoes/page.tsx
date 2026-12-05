import { requireStaff } from "@/lib/auth";
import Soon from "@/components/Soon";

export default async function Page() {
  await requireStaff(["marketing","operations"]);
  return <Soon title="Coleções" phase={2} items={["Criar coleções e vincular produtos","Imagens e descrição","Lançamento agendado"]} />;
}
