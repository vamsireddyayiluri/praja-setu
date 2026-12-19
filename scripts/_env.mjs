import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const rootDir = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

/**
 * Minimal .env.local parser for one-off Node scripts (this project's Next.js
 * app loads .env.local itself; these scripts run outside Next, so they need
 * their own tiny loader). No external dependency required.
 */
export function loadEnvLocal() {
  if (process.env.KENPATH_E2E_HOSTED === "1") {
    throw new Error(
      "Hosted verification seeds its own unique fixtures in Playwright. Local demo scripts are disabled in hosted mode.",
    );
  }

  if (process.env.KENPATH_E2E_LOCAL === "1") {
    const url = new URL(process.env.KENPATH_TEST_SUPABASE_URL ?? "http://invalid");
    const publishableKey = process.env.KENPATH_TEST_PUBLISHABLE_KEY;
    const serviceKey = process.env.KENPATH_TEST_SERVICE_KEY;
    if (!["localhost", "127.0.0.1"].includes(url.hostname) || !publishableKey || !serviceKey) {
      throw new Error(
        "Phase 2 scripts require an isolated loopback Supabase URL and its local keys.",
      );
    }
    return {
      NEXT_PUBLIC_SUPABASE_URL: url.origin,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: publishableKey,
      SUPABASE_SERVICE_ROLE_KEY: serviceKey,
    };
  }

  const envPath = path.join(rootDir, ".env.local");
  if (!existsSync(envPath)) {
    throw new Error(".env.local not found. Copy .env.example to .env.local and fill it in first.");
  }

  const env = {};
  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    const separatorIndex = trimmed.indexOf("=");
    if (separatorIndex === -1) continue;

    const key = trimmed.slice(0, separatorIndex).trim();
    let value = trimmed.slice(separatorIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    env[key] = value;
  }
  return env;
}

export function requireSupabaseServiceClientEnv() {
  const env = loadEnvLocal();
  const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must both be set in .env.local.",
    );
  }

  return { supabaseUrl, serviceRoleKey };
}
