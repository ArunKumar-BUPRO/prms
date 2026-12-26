import fs from "node:fs";
import path from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { PrismaClient } from "../src/generated/prisma/client";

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

function getConnectionString(): string {
  for (const key of ["DIRECT_URL", "DATABASE_URL"]) {
    const raw = readRawEnvValue(key);
    if (raw !== undefined && raw.includes("$")) {
      return raw;
    }
    const value = process.env[key] ?? raw;
    if (value) {
      return value;
    }
  }
  throw new Error("Neither DIRECT_URL nor DATABASE_URL is configured.");
}

const pool = new Pool({ connectionString: getConnectionString() });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const CATEGORIES = [
  {
    category_name: "Official Announcement",
    description:
      "Formal announcements issued by the University administration and governing bodies.",
  },
  {
    category_name: "Event & Convocation",
    description:
      "Press releases covering convocations, conferences, workshops, and campus events.",
  },
  {
    category_name: "Public Notice",
    description:
      "Statutory notices, circulars, schedules, and advisories for students and the public.",
  },
  {
    category_name: "Academic & Research",
    description:
      "Academic milestones, research breakthroughs, publications, and institutional collaborations.",
  },
];

const DEPARTMENTS = [
  "Office of the Registrar",
  "Controller of Examinations",
  "Public Relations & Media Cell",
  "Department of Computer Applications",
  "Student Welfare",
];

const DISTRICTS = ["Tirunelveli", "Chennai", "Madurai", "Coimbatore"];

async function main() {
  for (const category of CATEGORIES) {
    await prisma.category.upsert({
      where: { category_name: category.category_name },
      update: { description: category.description },
      create: category,
    });
  }

  for (const department_name of DEPARTMENTS) {
    await prisma.department.upsert({
      where: { department_name },
      update: {},
      create: { department_name },
    });
  }

  for (const district_name of DISTRICTS) {
    await prisma.district.upsert({
      where: { district_name },
      update: {},
      create: { district_name },
    });
  }

  const [categoryCount, departmentCount, districtCount] = await Promise.all([
    prisma.category.count(),
    prisma.department.count(),
    prisma.district.count(),
  ]);

  console.log(
    `Seeded master data successfully: ${categoryCount} categories, ${departmentCount} departments, ${districtCount} districts.`
  );
}

main()
  .catch((error) => {
    console.error("Failed to seed database:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
