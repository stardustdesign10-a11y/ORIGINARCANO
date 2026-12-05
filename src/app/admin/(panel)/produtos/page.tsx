import { requireStaff } from "@/lib/auth";
import Soon from "@/components/Soon";

export default async function Page() {
  await requireStaff(["operations"]);
  return <Soon title="Produtos" phase={2} items={["Cadastrar, editar, duplicar e excluir","Fotos, tamanhos, cores e preço promocional","Publicar e retirar da loja","Ações em lote"]} />;
}
