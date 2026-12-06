import { getCloudflareContext } from "@opennextjs/cloudflare";

type RuntimeBinding =
  | "NEXT_PUBLIC_SUPABASE_URL"
  | "SUPABASE_SERVICE_ROLE_KEY"
  | "ADMIN_REQUIRE_MFA"
  | "STORE_OPEN"
  | "PAYMENTS_SIMULATED";

type RuntimeBindings = Partial<Record<RuntimeBinding, string>>;

function getCloudflareBindings() {
  try {
    return getCloudflareContext().env as CloudflareEnv & RuntimeBindings;
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes("without having called") &&
      error.message.includes("initOpenNextCloudflareForDev")
    ) {
      return undefined;
    }
    throw error;
  }
}

export function getRuntimeBinding(name: RuntimeBinding, fallback?: string) {
  return getCloudflareBindings()?.[name] ?? process.env[name] ?? fallback;
}
