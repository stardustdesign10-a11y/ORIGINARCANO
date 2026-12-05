import { createClient } from "@supabase/supabase-js";

/**
 * Cliente com a chave service-role: ignora a RLS.
 * Use SOMENTE em código de servidor (rotas de API, Server Actions, Server Components),
 * e só depois de verificar a permissão de quem está chamando.
 */
export function adminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Variáveis do Supabase ausentes (URL ou SERVICE_ROLE_KEY).");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
