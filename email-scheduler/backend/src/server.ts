import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { env } from "./config/env";
import authRoutes from "./routes/auth";
import emailRoutes from "./routes/emails";
import leadRoutes from "./routes/leads";
import senderRoutes from "./routes/senders";

const app = express();

app.use(cors({ origin: env.frontendOrigin, credentials: true }));
app.use(cookieParser());
app.use(express.json());

app.use("/api", authRoutes);
app.use("/api", emailRoutes);
app.use("/api", leadRoutes);
app.use("/api", senderRoutes);

app.get("/health", (_req, res) => res.json({ ok: true }));

app.listen(env.port, () => {
  console.log(`[api] listening on http://localhost:${env.port}`);
});