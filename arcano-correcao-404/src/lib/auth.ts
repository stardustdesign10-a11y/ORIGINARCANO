import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getRuntimeBinding } from "@/lib/supabase/runtime-env";

export type Role = "owner" | "operations" | "finance" | "marketing";

export const can = (roles: Role[], allowed: Role[]) =>
  roles.includes("owner") || allowed.some((r) => roles.includes(r));

/**
 * Garante que o usuário é da equipe e tem um dos papéis permitidos.
 * allowed = [] significa "somente o administrador principal (owner)".
 * allowed = undefined significa "qualquer pessoa da equipe".
 */
export async function requireStaff(allowed?: Role[]) {
  const sb = await createClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) redirect("/admin/login");

  const { data: rows } = await sb.from("staff_roles").select("role").eq("user_id", user.id);
  const roles = (rows ?? []).map((r) => r.role as Role);
  if (roles.length === 0) redirect("/admin/login?erro=sem-acesso");

  if (getRuntimeBinding("ADMIN_REQUIRE_MFA", process.env.ADMIN_REQUIRE_MFA) === "true") {
    const { data: aal } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal?.currentLevel !== "aal2") redirect("/admin/mfa");
  }

  if (allowed && !can(roles, allowed)) redirect("/admin?erro=permissao");
  return { user, roles };
}
