import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(3000),
  TEMPORAL_ADDRESS: z.string().default('127.0.0.1:7233'),
  TEMPORAL_NAMESPACE: z.string().default('default'),
  TEMPORAL_TASK_QUEUE: z.string().default('hotel-offers'),
  REDIS_URL: z.string().default('redis://127.0.0.1:6380'),
  APP_BASE_URL: z.string().url().default('http://127.0.0.1:3000'),
  SUPPLIER_HTTP_TIMEOUT_MS: z.coerce.number().default(8000),
  REDIS_CACHE_TTL_SECONDS: z.coerce.number().default(3600),
  FAIL_SUPPLIER_A: z
    .string()
    .optional()
    .transform((v) => v === '1' || v === 'true'),
  FAIL_SUPPLIER_B: z
    .string()
    .optional()
    .transform((v) => v === '1' || v === 'true'),
});

export type AppConfig = z.infer<typeof envSchema>;

function loadConfig(): AppConfig {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const msg = parsed.error.flatten().fieldErrors;
    throw new Error(`Invalid environment: ${JSON.stringify(msg)}`);
  }
  return parsed.data;
}

export const config = loadConfig();
