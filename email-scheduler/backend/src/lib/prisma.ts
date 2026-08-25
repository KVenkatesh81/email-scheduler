import { PrismaClient } from "@prisma/client";

// Reuse a single PrismaClient instance across hot reloads in dev
// (tsx watch would otherwise open a fresh pool on every file save).
declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined;
}

export const prisma = global.__prisma ?? new PrismaClient();

if (env_is_dev()) {
  global.__prisma = prisma;
}

function env_is_dev() {
  return process.env.NODE_ENV !== "production";
}