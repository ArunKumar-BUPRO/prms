import fs from "node:fs";
import path from "node:path";
import { defineConfig } from "prisma/config";

function readRawEnvValue(key: string): string | undefined {
  const candidates = [".env.local", ".env"];

  for (const filename of candidates) {
    const filePath = path.join(process.cwd(), filename);
    if (!fs.existsSync(filePath)) continue;

    const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;

      const eqIndex = trimmed.indexOf("=");
      if (eqIndex === -1) continue;

      const entryKey = trimmed.slice(0, eqIndex).trim();
      if (entryKey !== key) continue;

      let value = trimmed.slice(eqIndex + 1).trim();
      if (
        value.length >= 2 &&
        ((value.startsWith('"') && value.endsWith('"')) ||
          (value.startsWith("'") && value.endsWith("'")))
      ) {
        value = value.slice(1, -1);
      }
      return value;
    }
  }

  return undefined;
}

function getEnvNoExpand(key: string): string | undefined {
  const raw = readRawEnvValue(key);
  if (raw !== undefined && raw.includes("$")) {
    return raw;
  }
  return process.env[key] ?? raw;
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Prisma 7 CLI commands (migrations / db push / introspection) use a single
    // datasource URL. Point it to DIRECT_URL so schema changes bypass poolers.
    url: getEnvNoExpand("DIRECT_URL") ?? getEnvNoExpand("DATABASE_URL"),
  },
});
