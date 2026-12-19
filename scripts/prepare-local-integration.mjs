import { randomUUID } from "node:crypto";
import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const projectId = `prajasetu-verify-${randomUUID().slice(0, 8)}`;
const folder = join(root, ".kenpath-phase2", projectId);
const supabase = join(folder, "supabase");
const apiPort = Number(process.argv[2] ?? 55421);
if (!Number.isInteger(apiPort) || apiPort < 1025 || apiPort > 65533) {
  throw new Error("Supply a port from 1025 to 65533. PostgreSQL uses the next port.");
}

mkdirSync(supabase, { recursive: true });
cpSync(join(root, "supabase", "migrations"), join(supabase, "migrations"), { recursive: true });
cpSync(join(root, "supabase", "seed.sql"), join(supabase, "seed.sql"));
const config = {
  project_id: projectId,
  api: {
    enabled: true,
    port: apiPort,
    schemas: ["public"],
    extra_search_path: ["public", "extensions"],
  },
  db: {
    port: apiPort + 1,
    shadow_port: apiPort - 1,
    major_version: 17,
    migrations: { enabled: true },
    seed: { enabled: true, sql_paths: ["./seed.sql"] },
    pooler: { enabled: false },
  },
  auth: { enabled: true, site_url: "http://127.0.0.1:3112", enable_signup: false },
  realtime: { enabled: false },
  storage: { enabled: true, file_size_limit: "10MiB", image_transformation: { enabled: false } },
  studio: { enabled: false },
  local_smtp: { enabled: false },
  edge_runtime: { enabled: false },
  analytics: { enabled: false },
};
writeFileSync(join(supabase, "config.jsonc"), JSON.stringify(config, null, 2) + "\n", {
  flag: "wx",
});
console.log(folder);
