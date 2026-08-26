import { Router } from "express";
import { OAuth2Client } from "google-auth-library";
import { env } from "../config/env";
import { prisma } from "../lib/prisma";
import { signSession } from "../services/session";
import { requireAuth } from "../middleware/requireAuth";

const router = Router();
const googleClient = new OAuth2Client(env.googleClientId);

router.post("/auth/google", async (req, res) => {
  const { idToken } = req.body as { idToken?: string };
  if (!idToken) {
    return res.status(400).json({ error: "idToken is required" });
  }

  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken,
      audience: env.googleClientId,
    });
    payload = ticket.getPayload();
  } catch {
    return res.status(401).json({ error: "Invalid Google ID token" });
  }

  if (!payload?.sub || !payload.email) {
    return res.status(401).json({ error: "Google token missing required fields" });
  }

  const user = await prisma.user.upsert({
    where: { googleId: payload.sub },
    update: { name: payload.name ?? "", avatar: payload.picture },
    create: {
      googleId: payload.sub,
      email: payload.email,
      name: payload.name ?? payload.email,
      avatar: payload.picture,
    },
  });

  const token = signSession({ userId: user.id });

  const isCrossSite = env.nodeEnv === "production" || !env.frontendOrigin.includes("localhost");

  res.cookie(env.cookieName, token, {
    httpOnly: true,
    // Codespaces forwards frontend/backend to different subdomains, which
    // browsers treat as cross-site — SameSite=Lax would silently block
    // the cookie from being sent back on API calls. SameSite=None
    // requires Secure, which Codespaces' https forwarding satisfies.
    secure: isCrossSite,
    sameSite: isCrossSite ? "none" : "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  res.json({ id: user.id, name: user.name, email: user.email, avatar: user.avatar });
});

router.get("/me", requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.userId! } });
  if (!user) return res.status(404).json({ error: "User not found" });
  res.json({ id: user.id, name: user.name, email: user.email, avatar: user.avatar });
});

router.post("/auth/logout", (_req, res) => {
  res.clearCookie(env.cookieName);
  res.json({ ok: true });
});

export default router;
