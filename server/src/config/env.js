import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const optionalString = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z.string().trim().min(1).optional(),
);

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().url().refine(
    (value) => value.startsWith('postgresql://') || value.startsWith('postgres://'),
    'DATABASE_URL must use a PostgreSQL connection URL',
  ),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  APP_URL: z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
    z.string().trim().url().refine((value) => {
      const url = new URL(value);
      return (url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password;
    }, 'APP_URL must be an http:// or https:// URL without embedded credentials').optional(),
  ),
  JWT_SECRET: z.string().min(32),
  JWT_TTL_SECONDS: z.coerce.number().int().positive().default(604800),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  ENABLE_DEMO_RESET: z.enum(['true', 'false']).default('true').transform((value) => value === 'true'),
  TRUST_PROXY: z.enum(['true', 'false']).default('false').transform((value) => value === 'true'),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(1).max(5).default(1),
  OPENAI_API_KEY: z.preprocess((value) => value === '' ? undefined : value, z.string().trim().min(1).optional()),
  OPENAI_BASE_URL: z.string().url().refine((value) => {
    const url = new URL(value);
    return (url.protocol === 'https:' || ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))
      && !url.username
      && !url.password;
  }, 'OPENAI_BASE_URL must use HTTPS except for a local development URL').default('https://api.openai.com/v1'),
  OPENAI_MODEL: z.string().trim().min(1).default('gpt-4o-mini'),
  OPENAI_TIMEOUT_MS: z.coerce.number().int().min(1000).max(60000).default(25000),
}).superRefine((data, ctx) => {
  const entries = data.CORS_ORIGIN.split(',').map((origin) => origin.trim()).filter(Boolean);
  if (entries.length === 0) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['CORS_ORIGIN'],
      message: 'CORS_ORIGIN must include at least one allowed origin',
    });
    return;
  }
  if (data.NODE_ENV === 'production') {
    for (const origin of entries) {
      if (origin === '*') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['CORS_ORIGIN'],
          message: 'CORS_ORIGIN must not use wildcard * in production',
        });
        return;
      }
      let parsed;
      try {
        parsed = new URL(origin);
      } catch {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['CORS_ORIGIN'],
          message: 'CORS_ORIGIN entries must be valid origins (e.g. https://your-app.vercel.app)',
        });
        return;
      }
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['CORS_ORIGIN'],
          message: 'CORS_ORIGIN entries must use https:// (or http:// only for local testing)',
        });
        return;
      }
    }
  }
});

function normalizeCorsOrigins(raw) {
  return [...new Set(
    raw
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean)
      .map((origin) => {
        try {
          return new URL(origin).origin;
        } catch {
          return origin;
        }
      }),
  )];
}

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.error('Invalid server environment:', parsedEnv.error.flatten().fieldErrors);
  process.exit(1);
}

const corsOrigins = normalizeCorsOrigins(parsedEnv.data.CORS_ORIGIN);

export const env = {
  port: parsedEnv.data.PORT,
  databaseUrl: parsedEnv.data.DATABASE_URL,
  corsOrigins,
  appUrl: (parsedEnv.data.APP_URL || corsOrigins[0]).replace(/\/+$/, ''),
  jwtSecret: parsedEnv.data.JWT_SECRET,
  jwtTtlSeconds: parsedEnv.data.JWT_TTL_SECONDS,
  nodeEnv: parsedEnv.data.NODE_ENV,
  enableDemoReset: parsedEnv.data.ENABLE_DEMO_RESET,
  trustProxy: parsedEnv.data.TRUST_PROXY,
  trustProxyHops: parsedEnv.data.TRUST_PROXY_HOPS,
  openaiApiKey: parsedEnv.data.OPENAI_API_KEY,
  openaiBaseUrl: parsedEnv.data.OPENAI_BASE_URL.replace(/\/+$/, ''),
  openaiModel: parsedEnv.data.OPENAI_MODEL,
  openaiTimeoutMs: parsedEnv.data.OPENAI_TIMEOUT_MS,
};