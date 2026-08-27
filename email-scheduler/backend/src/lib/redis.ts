import IORedis from "ioredis";
import { env } from "../config/env";

// BullMQ's own docs require maxRetriesPerRequest: null on any connection
// it's handed — otherwise ioredis gives up on blocking commands (used
// internally for the delayed-job polling) after a few retries.
//
// Two connection shapes are supported: a single REDIS_URL (what Railway,
// Render, and most hosted Redis providers give you — e.g.
// redis://default:password@host:port), or separate REDIS_HOST/REDIS_PORT
// vars (what local Docker Compose uses). REDIS_URL takes priority when set.
export const redis = process.env.REDIS_URL
  ? new IORedis(process.env.REDIS_URL, {
      maxRetriesPerRequest: null,
      retryStrategy: (times) => Math.min(times * 200, 2000),
    })
  : new IORedis({
      host: env.redisHost,
      port: env.redisPort,
      password: env.redisPassword,
      maxRetriesPerRequest: null,
    });

redis.on("error", (err: any) => {
  console.error(
    "[redis] connection error:",
    err?.message || err?.code || JSON.stringify(err?.errors ?? err) || String(err)
  );
});
