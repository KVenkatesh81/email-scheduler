export const env = {
  defaultDelayMs: Number(import.meta.env.VITE_DEFAULT_DELAY_MS) || 2000,
  defaultHourlyLimit: Number(import.meta.env.VITE_DEFAULT_HOURLY_LIMIT) || 100,
};