/**
 * Centralised access to server-only configuration.
 *
 * `NEXT_PUBLIC_*` variables are intentionally read with their literal,
 * static property name directly inside `src/lib/supabase/*` (and never
 * routed through a dynamic lookup here), because Next.js only inlines
 * `process.env.NEXT_PUBLIC_*` references into the browser bundle when the
 * property access is static. Everything in this file is for secrets that
 * must never reach the client, so dynamic lookups are safe here.
 */

function readServerEnv(name: string): string | undefined {
  return process.env[name];
}

function requireServerEnv(name: string): string {
  const value = readServerEnv(name);
  if (!value) {
    throw new Error(
      `Missing required environment variable "${name}". Copy .env.example to .env.local and set it.`,
    );
  }
  return value;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
}

export function isSupabaseServiceRoleConfigured(): boolean {
  return Boolean(readServerEnv("SUPABASE_SERVICE_ROLE_KEY"));
}

export function getSupabaseServiceRoleKey(): string {
  return requireServerEnv("SUPABASE_SERVICE_ROLE_KEY");
}

export function isOpenAiConfigured(): boolean {
  return Boolean(readServerEnv("OPENAI_API_KEY"));
}

export function getOpenAiConfig(): { apiKey: string; model: string } {
  return {
    apiKey: requireServerEnv("OPENAI_API_KEY"),
    model: readServerEnv("OPENAI_MODEL") ?? "gpt-4o-mini",
  };
}

export function getAppUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
}
