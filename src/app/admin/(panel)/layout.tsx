import Link from "next/link";
import { requireStaff, can, type Role } from "@/lib/auth";
import { signOut } from "../actions";

const NAV: { href: string; label: string; roles: Role[]; phase?: 2 | 3 }[] = [
  { href: "/admin", label: "Dashboard", roles: ["operations", "finance", "marketing"] },
  { href: "/admin/leads", label: "Lista de espera", roles: ["marketing"] },
  { href: "/admin/conteudo", label: "Conteúdo", roles: ["marketing"] },
  { href: "/admin/produtos", label: "Produtos", roles: ["operations"] },
  { href: "/admin/categorias", label: "Categorias", roles: ["operations"] },
  { href: "/admin/colecoes", label: "Coleções", roles: ["marketing", "operations"] },
  { href: "/admin/estoque", label: "Estoque", roles: ["operations"] },
  { href: "/admin/pedidos", label: "Pedidos", roles: ["operations"], phase: 2 },
  { href: "/admin/clientes", label: "Clientes", roles: ["operations"], phase: 2 },
  { href: "/admin/pagamentos", label: "Pagamentos", roles: ["finance"], phase: 3 },
  { href: "/admin/entregas", label: "Entregas", roles: ["operations"], phase: 3 },
  { href: "/admin/cupons", label: "Cupons", roles: ["marketing"], phase: 3 },
  { href: "/admin/relatorios", label: "Relatórios", roles: ["finance"], phase: 3 },
  { href: "/admin/usuarios", label: "Usuários", roles: [] },
  { href: "/admin/configuracoes", label: "Configurações", roles: [], phase: 2 },
];

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const { user, roles } = await requireStaff();
  return (
    <div className="adm">
      <aside>
        <p className="brand">ARCANO</p>
        <p className="mono" style={{ color: "var(--mute)", margin: 0 }}>Painel</p>
        <nav>
          {NAV.filter((n) => can(roles, n.roles)).map((n) => (
            <Link key={n.href} href={n.href}>
              {n.label}
              {n.phase && <span className="ph">F{n.phase}</span>}
            </Link>
          ))}
        </nav>
        <p><small>{user.email}</small></p>
        <form action={signOut}><button className="btn o" type="submit">Sair</button></form>
      </aside>
      <main>{children}</main>
    </div>
  );
}
