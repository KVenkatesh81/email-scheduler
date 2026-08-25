import "dotenv/config";

// Small helper so a missing required var fails fast at boot instead of
// surfacing as a confusing runtime error later (e.g. NaN delay).
function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required env var: ${name}`);
  }
  return value;
}

function optionalInt(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new Error(`Env var ${name} must be a non-negative number, got: ${raw}`);
  }
  return parsed;
}

export const env = {
  port: optionalInt("PORT", 4000),
  nodeEnv: process.env.NODE_ENV ?? "development",
  frontendOrigin: process.env.FRONTEND_ORIGIN ?? "http://localhost:5173",

  jwtSecret: required("JWT_SECRET"),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "7d",
  cookieName: process.env.COOKIE_NAME ?? "session",

  googleClientId: required("GOOGLE_CLIENT_ID"),

  databaseUrl: required("DATABASE_URL"),

  redisHost: process.env.REDIS_HOST ?? "localhost",
  redisPort: optionalInt("REDIS_PORT", 6379),
  redisPassword: process.env.REDIS_PASSWORD || undefined,

  etherealUser: required("ETHEREAL_USER"),
  etherealPass: required("ETHEREAL_PASS"),

  // Throughput knobs — every one of these is read here and nowhere else
  // is allowed to hardcode a number for these concerns.
  workerConcurrency: optionalInt("WORKER_CONCURRENCY", 5),
  minDelayMs: optionalInt("MIN_DELAY_MS", 2000),
  maxEmailsPerHour: optionalInt("MAX_EMAILS_PER_HOUR", 100),
} as const;