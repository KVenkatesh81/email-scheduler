import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { env } from "../config/env";
import { requireAuth } from "../middleware/requireAuth";
import { enqueueScheduledEmail } from "../queue/queue";

const router = Router();

const scheduleSchema = z.object({
  senderId: z.string().uuid(),
  subject: z.string().min(1),
  body: z.string().min(1),
  recipients: z.array(z.string().email()).min(1),
  startTime: z.string().datetime().optional(), // ISO string; omitted = now
  delayBetweenEmails: z.number().int().min(0).optional(),
  hourlyLimit: z.number().int().min(1).optional(),
});

router.post("/schedule", requireAuth, async (req, res) => {
  const parsed = scheduleSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }
  const { senderId, subject, body, recipients, startTime, delayBetweenEmails, hourlyLimit } = parsed.data;

  // Ownership check — a sender must belong to the calling user.
  const sender = await prisma.sender.findFirst({ where: { id: senderId, userId: req.userId! } });
  if (!sender) {
    return res.status(404).json({ error: "Sender not found" });
  }

  const delayMs = delayBetweenEmails ?? env.minDelayMs;
  const limit = hourlyLimit ?? env.maxEmailsPerHour;
  const baseTime = startTime ? new Date(startTime) : new Date();

  // Stagger each recipient's scheduledAt by delayMs so the requested
  // "delay between 2 emails" is reflected in the stored/displayed time,
  // even though the worker's own limiter is the actual enforcement point.
  const created = await prisma.$transaction(
    recipients.map((recipient, i) =>
      prisma.scheduledEmail.create({
        data: {
          senderId,
          recipient,
          subject,
          body,
          scheduledAt: new Date(baseTime.getTime() + i * delayMs),
          delayMs,
          hourlyLimit: limit,
          status: "queued",
        },
      })
    )
  );

  // Enqueue after the DB rows exist and have ids to use as job IDs.
  for (const row of created) {
    await enqueueScheduledEmail({ scheduledEmailId: row.id, scheduledAt: row.scheduledAt });
    await prisma.scheduledEmail.update({ where: { id: row.id }, data: { bullJobId: row.id } });
  }

  res.status(201).json({ created: created.length, emails: created });
});

router.get("/emails/scheduled", requireAuth, async (req, res) => {
  const emails = await prisma.scheduledEmail.findMany({
    where: {
      status: { in: ["queued", "rescheduled"] },
      sender: { userId: req.userId! },
    },
    include: { sender: true },
    orderBy: { scheduledAt: "asc" },
  });
  res.json(emails);
});

router.get("/emails/sent", requireAuth, async (req, res) => {
  const emails = await prisma.scheduledEmail.findMany({
    where: {
      status: { in: ["sent", "failed"] },
      sender: { userId: req.userId! },
    },
    include: { sender: true },
    orderBy: { sentAt: "desc" },
  });
  res.json(emails);
});

export default router;