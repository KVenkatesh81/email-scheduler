import { Worker, DelayedError, type Job } from "bullmq";
import { redis } from "../lib/redis";
import { prisma } from "../lib/prisma";
import { env } from "../config/env";
import { EMAIL_QUEUE_NAME, type EmailJobData } from "./queue";
import { reserveHourlySlot } from "../services/rateLimiter";
import { sendEmail } from "../services/mailer";

/**
 * TS note: `Job<EmailJobData>` types `job.data` for us; `token` is a
 * string BullMQ hands the processor so it can later prove "I still own
 * this job" when calling job-control methods like moveToDelayed.
 */
async function processEmailJob(job: Job<EmailJobData>, token?: string) {
  const { scheduledEmailId } = job.data;

  const scheduledEmail = await prisma.scheduledEmail.findUnique({
    where: { id: scheduledEmailId },
    include: { sender: true },
  });

  if (!scheduledEmail) {
    // Row was deleted out from under us — nothing to do, don't retry.
    console.warn(`[worker] ScheduledEmail ${scheduledEmailId} not found, skipping`);
    return;
  }

  // Idempotency guard #2 (the deterministic jobId is guard #1): even if
  // this job somehow got processed twice, a row already marked 'sent'
  // is never re-sent.
  if (scheduledEmail.status === "sent") {
    console.log(`[worker] ${scheduledEmailId} already sent, skipping`);
    return;
  }

  // --- Hourly rate limit check (Redis-backed, safe across workers) ---
  const slot = await reserveHourlySlot(scheduledEmail.senderId, scheduledEmail.hourlyLimit);

  if (!slot.allowed) {
    await prisma.scheduledEmail.update({
      where: { id: scheduledEmailId },
      data: { status: "rescheduled", scheduledAt: slot.retryAt },
    });

    console.log(
      `[worker] hourly limit hit for sender ${scheduledEmail.senderId}, ` +
        `moving ${scheduledEmailId} to ${slot.retryAt.toISOString()}`
    );

    // This is the key mechanism: move the SAME job (same id, same
    // history) forward in time instead of failing it or creating a new
    // job. That preserves idempotency (jobId never changes) and keeps
    // this job's place in BullMQ's internal bookkeeping.
    if (token) {
      await job.moveToDelayed(slot.retryAt.getTime(), token);
    }
    // Throwing DelayedError after moveToDelayed tells BullMQ "this job
    // isn't actually finished, don't mark it completed or failed" — it's
    // the documented way to bail out of a processor after rescheduling.
    throw new DelayedError();
  }

  // --- Send ---
  try {
    const result = await sendEmail({
      fromAddress: scheduledEmail.sender.email,
      to: scheduledEmail.recipient,
      subject: scheduledEmail.subject,
      html: scheduledEmail.body,
    });

    await prisma.scheduledEmail.update({
      where: { id: scheduledEmailId },
      data: { status: "sent", sentAt: new Date() },
    });

    console.log(
      `[worker] sent ${scheduledEmailId} to ${scheduledEmail.recipient}` +
        (result.previewUrl ? ` (preview: ${result.previewUrl})` : "")
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await prisma.scheduledEmail.update({
      where: { id: scheduledEmailId },
      data: { status: "failed", lastError: message, attempts: { increment: 1 } },
    });
    // Rethrow so BullMQ's built-in attempts/backoff (set in queue.ts)
    // still applies on top of our own status bookkeeping.
    throw err;
  }
}

export const emailWorker = new Worker<EmailJobData>(EMAIL_QUEUE_NAME, processEmailJob, {
  connection: redis,
  concurrency: env.workerConcurrency,
  // Throttles how fast the worker STARTS new jobs (max 1 per minDelayMs),
  // independent of `concurrency` (which bounds how many can be
  // in-flight at once). With concurrency=1 these two together give you
  // strict one-at-a-time pacing; with concurrency>1 you allow overlap
  // for slow sends while still capping start rate. Documented trade-off
  // in the README.
  limiter: {
    max: 1,
    duration: env.minDelayMs,
  },
});

emailWorker.on("failed", (job, err) => {
  if (err instanceof DelayedError) return; // expected control-flow, not a real failure
  console.error(`[worker] job ${job?.id} failed:`, err.message);
});

emailWorker.on("error", (err) => {
  console.error("[worker] worker error:", err.message);
});