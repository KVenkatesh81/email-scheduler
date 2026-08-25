import type { Request, Response, NextFunction } from "express";
import { env } from "../config/env";
import { verifySession } from "../services/session";

// TS note: augmenting Express's Request type so `req.userId` is typed
// everywhere instead of using `any`.
declare global {
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = req.cookies?.[env.cookieName];
  if (!token) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  try {
    const payload = verifySession(token);
    req.userId = payload.userId;
    next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired session" });
  }
}