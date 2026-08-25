import IORedis from "ioredis";
import { env } from "../config/env";

// BullMQ's own docs require maxRetriesPerRequest: null on any connection
// it's handed — otherwise ioredis gives up on blocking commands (used
// internally for the delayed-job polling) after a few retries.
export const redis = new IORedis({
  host: env.redisHost,
  port: env.redisPort,
  password: env.redisPassword,
  maxRetriesPerRequest: null,
});

redis.on("error", (err) => {
  console.error("[redis] connection error:", err.message);
});