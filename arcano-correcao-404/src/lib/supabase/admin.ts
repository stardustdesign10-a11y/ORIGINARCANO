import { createClient } from "@supabase/supabase-js";
import { getRuntimeBinding } from "@/lib/supabase/runtime-env";

function safeErrorMessage(error: unknown, url: string, key: string) {
  let message = error instanceof Error ? error.message : String(error);
  if (url) message = message.split(url).join("[redacted-url]");
  if (key) message = message.split(key).join("[redacted-key]");
  return message
    .replace(/https?:\/\/[^\s"'<>]+/gi, "[redacted-url]")
    .replace(/\bsb_(?:secret|publishable)_[A-Za-z0-9_-]+/gi, "[redacted-key]")
    .replace(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, "[redacted-token]")
    .replace(/\b[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}\b/gi, "[redacted-id]")
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, "[redacted-email]")
    .replace(/\b(authorization|apikey|cookie|set-cookie)\s*[:=]\s*[^,;]+/gi, "$1=[redacted]")
    .slice(0, 300);
}

/**
 * Cliente com a chave service-role: ignora a RLS.
 * Use SOMENTE em código de servidor (rotas de API, Server Actions, Server Components),
 * e só depois de verificar a permissão de quem está chamando.
 */
export function adminClient() {
  const url = getRuntimeBinding("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL);
  const key = getRuntimeBinding("SUPABASE_SERVICE_ROLE_KEY", process.env.SUPABASE_SERVICE_ROLE_KEY);
  try {
if (!url) throw new Error("Falta a variável NEXT_PUBLIC_SUPABASE_URL.");
if (!key) throw new Error("Falta a variável SUPABASE_SERVICE_ROLE_KEY.");
    return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  } catch (error) {
    console.error("[admin] Supabase client initialization failed:", safeErrorMessage(error, url ?? "", key ?? ""));
    throw error;
  }
}
