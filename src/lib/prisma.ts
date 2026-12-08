import { PrismaClient } from "@prisma/client";
import { PrismaNeon } from "@prisma/adapter-neon";

// Reuse one Prisma client across hot reloads in development.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient(): PrismaClient {
  const url = process.env.DATABASE_URL ?? "";
  // Cloudflare Workers cannot run Prisma's Rust query engine, so when
  // the database is PostgreSQL (Neon in production) queries go through
  // the Neon serverless driver adapter instead. In plain Node with a
  // non-Postgres URL (local SQLite dev), the regular engine is used.
  if (url.startsWith("postgres")) {
    return new PrismaClient({
      adapter: new PrismaNeon({ connectionString: url }),
    });
  }
  return new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

export const prisma = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
