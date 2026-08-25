import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { requireAuth } from "../middleware/requireAuth";

const router = Router();

router.get("/senders", requireAuth, async (req, res) => {
  const senders = await prisma.sender.findMany({
    where: { userId: req.userId! },
    orderBy: { createdAt: "asc" },
  });
  res.json(senders);
});

const createSenderSchema = z.object({ email: z.string().email() });

router.post("/senders", requireAuth, async (req, res) => {
  const parsed = createSenderSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }

  const sender = await prisma.sender.upsert({
    where: { userId_email: { userId: req.userId!, email: parsed.data.email } },
    update: {},
    create: { userId: req.userId!, email: parsed.data.email },
  });

  res.status(201).json(sender);
});

export default router;