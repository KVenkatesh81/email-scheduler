import { emailWorker } from "./queue/worker";
import { prisma } from "./lib/prisma";
import { redis } from "./lib/redis";

console.log("[worker] starting, listening for email-send jobs...");

/**
 * Graceful shutdown matters specifically for the "survives restarts"
 * requirement: on SIGTERM/SIGINT we let in-flight jobs finish (or BullMQ
 * re-queues them) rather than killing the process mid-send, which could
 * otherwise leave a row stuck in an inconsistent state.
 */
async function shutdown(signal: string) {
  console.log(`[worker] received ${signal}, shutting down gracefully...`);
  await emailWorker.close();
  await prisma.$disconnect();
  redis.disconnect();
  process.exit(0);
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));