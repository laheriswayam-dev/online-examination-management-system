import { PrismaClient } from "@prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import path from "path";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function verifyPrismaDelegates(client: PrismaClient): void {
  const requiredDelegates = [
    "user",
    "course",
    "courseEnrollment",
    "facultyCourseAssignment",
    "exam",
    "examBlueprint",
    "question",
    "examRule",
    "examRuleVersion",
    "examAttempt",
    "answer",
    "reEvaluationRequest",
    "notification",
    "proctorTelemetryEvent",
    "auditLog",
  ];

  const missing = requiredDelegates.filter((d) => typeof (client as unknown as Record<string, unknown>)[d] === "undefined");
  if (missing.length > 0) {
    console.error(
      `[PRISMA DIAGNOSTIC ERROR] The generated Prisma Client is missing delegates: ${missing.join(", ")}. Run 'npx prisma generate' to synchronize the client.`
    );
  }
}

function createPrismaClient(): PrismaClient {
  const dbPath = path.join(process.cwd(), "prisma", "dev.db");
  const adapter = new PrismaBetterSqlite3({ url: dbPath });
  const client = new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });
  
  if (process.env.NODE_ENV !== "production") {
    verifyPrismaDelegates(client);
  }
  
  return client;
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export default prisma;
