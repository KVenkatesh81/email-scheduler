import { Queue } from "bullmq";
import { redis } from "../lib/redis";

export const EMAIL_QUEUE_NAME = "email-send";

// TS note: Queue<T> is generic over the job's `data` payload type — this
// gives us autocomplete/type-checking on job.data wherever we read it,
// instead of it being `any`.
export interface EmailJobData {
  scheduledEmailId: string;
}

export const emailQueue = new Queue<EmailJobData>(EMAIL_QUEUE_NAME, {
  connection: redis,
  defaultJobOptions: {
    // Keep a bounded history for debugging without letting Redis grow
    // unbounded — completed/failed jobs are already mirrored into MySQL
    // via ScheduledEmail.status, so we don't need BullMQ to be the
    // long-term source of truth.
    removeOnComplete: { count: 1000 },
    removeOnFail: { count: 1000 },
    attempts: 3,
    backoff: { type: "exponential", delay: 5000 },
  },
});

/**
 * Enqueues (or re-enqueues) a delayed send job.
 *
 * The job ID is deterministic — it's the ScheduledEmail row's own id —
 * which is what makes this idempotent: calling this twice for the same
 * row is a no-op the second time (BullMQ rejects duplicate job IDs),
 * and the worker double-checks DB status before sending as a second
 * layer of protection against duplicate sends.
 */
export async function enqueueScheduledEmail(params: {
  scheduledEmailId: string;
  scheduledAt: Date;
}) {
  const delayMs = Math.max(0, params.scheduledAt.getTime() - Date.now());

  await emailQueue.add(
    "send",
    { scheduledEmailId: params.scheduledEmailId },
    {
      jobId: params.scheduledEmailId,
      delay: delayMs,
    }
  );
}