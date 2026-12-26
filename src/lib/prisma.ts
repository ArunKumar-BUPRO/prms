import fs from "node:fs";
import path from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { PrismaClient } from "@/generated/prisma/client";

function readRawEnvValue(key: string): string | undefined {
  const candidates = [
    path.join(/* turbopackIgnore: true */ process.cwd(), ".env.local"),
    path.join(/* turbopackIgnore: true */ process.cwd(), ".env"),
  ];

  for (const filePath of candidates) {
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

function getDatabaseUrl(): string {
  // @next/env uses dotenv-expand, which can corrupt passwords containing `$`.
  // When .env/.env.local contains a literal `$` in DATABASE_URL, read the raw
  // line directly without variable expansion.
  const raw = readRawEnvValue("DATABASE_URL");
  if (raw !== undefined && raw.includes("$")) {
    return raw;
  }

  const connectionString = process.env.DATABASE_URL ?? raw;
  if (!connectionString) {
    throw new Error("DATABASE_URL environment variable is not configured.");
  }
  return connectionString;
}

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  pgPool?: Pool;
};

function createPrismaClient(): PrismaClient {
  const connectionString = getDatabaseUrl();
  const pool = globalForPrisma.pgPool ?? new Pool({ connectionString });
  if (process.env.NODE_ENV !== "production") {
    globalForPrisma.pgPool = pool;
  }
  const adapter = new PrismaPg(pool);
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export default prisma;
