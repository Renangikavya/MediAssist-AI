import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().url().refine(
    (value) => value.startsWith('postgresql://') || value.startsWith('postgres://'),
    'DATABASE_URL must use a PostgreSQL connection URL',
  ),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  JWT_SECRET: z.string().min(32),
  JWT_TTL_SECONDS: z.coerce.number().int().positive().default(604800),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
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
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.error('Invalid server environment:', parsedEnv.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = {
  port: parsedEnv.data.PORT,
  databaseUrl: parsedEnv.data.DATABASE_URL,
  corsOrigins: parsedEnv.data.CORS_ORIGIN.split(',').map((origin) => origin.trim()),
  jwtSecret: parsedEnv.data.JWT_SECRET,
  jwtTtlSeconds: parsedEnv.data.JWT_TTL_SECONDS,
  nodeEnv: parsedEnv.data.NODE_ENV,
  trustProxy: parsedEnv.data.TRUST_PROXY,
  trustProxyHops: parsedEnv.data.TRUST_PROXY_HOPS,
  openaiApiKey: parsedEnv.data.OPENAI_API_KEY,
  openaiBaseUrl: parsedEnv.data.OPENAI_BASE_URL.replace(/\/+$/, ''),
  openaiModel: parsedEnv.data.OPENAI_MODEL,
  openaiTimeoutMs: parsedEnv.data.OPENAI_TIMEOUT_MS,
};