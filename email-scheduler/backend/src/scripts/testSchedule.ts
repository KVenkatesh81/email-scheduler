/**
 * Manual test harness for the restart-survival requirement — NOT part of
 * the app itself. Run with: npx tsx src/scripts/testSchedule.ts
 *
 * It creates a user/sender/scheduled-email row and enqueues a delayed
 * BullMQ job for ~30s from now. The idea:
 *   1. Run this script.
 *   2. Start the worker: npm run dev:worker
 *   3. Kill the worker (Ctrl+C) before the 30s elapses.
 *   4. Start it again: npm run dev:worker
 *   5. Confirm the email still sends at (roughly) the original time,
 *      not immediately and not never.
 */
import { prisma } from "../lib/prisma";
import { enqueueScheduledEmail } from "../queue/queue";

async function main() {
  const user = await prisma.user.upsert({
    where: { googleId: "test-google-id" },
    update: {},
    create: {
      googleId: "test-google-id",
      name: "Test User",
      email: "test-user@example.com",
    },
  });

  const sender = await prisma.sender.upsert({
    where: { userId_email: { userId: user.id, email: "sender@example.com" } },
    update: {},
    create: { userId: user.id, email: "sender@example.com" },
  });

  const scheduledAt = new Date(Date.now() + 30_000); // 30s from now

  const scheduledEmail = await prisma.scheduledEmail.create({
    data: {
      senderId: sender.id,
      recipient: "recipient@example.com",
      subject: "Restart-survival test",
      body: "<p>If you got this, delayed jobs survive a worker restart.</p>",
      scheduledAt,
      delayMs: 2000,
      hourlyLimit: 100,
      status: "queued",
      bullJobId: undefined, // set below after enqueue succeeds conceptually
    },
  });

  await enqueueScheduledEmail({ scheduledEmailId: scheduledEmail.id, scheduledAt });

  await prisma.scheduledEmail.update({
    where: { id: scheduledEmail.id },
    data: { bullJobId: scheduledEmail.id },
  });

  console.log(`Created ScheduledEmail ${scheduledEmail.id}, due at ${scheduledAt.toISOString()}`);
  console.log("Now start/restart the worker within the next 30s and watch it still fire.");

  await prisma.$disconnect();
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});