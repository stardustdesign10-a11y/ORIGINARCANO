import { adminClient } from "@/lib/supabase/admin";

/** Registra uma ação administrativa na tabela audit_log. */
export async function audit(
  actorId: string,
  action: string,
  entity: string,
  entityId?: string,
  details?: Record<string, unknown>
) {
  try {
    await adminClient().from("audit_log").insert({
      actor_id: actorId,
      action,
      entity,
      entity_id: entityId ?? null,
      details: details ?? null,
    });
  } catch (e) {
    console.error("falha ao gravar auditoria", e);
  }
}
