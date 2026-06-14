import "server-only";

import { z } from "zod";

const optionalString = z
  .string()
  .trim()
  .transform((value) => (value.length > 0 ? value : undefined))
  .optional();

const envSchema = z.object({
  DATABASE_URL: optionalString,
  NEXTAUTH_SECRET: optionalString,
  DEEPSEEK_API_KEY: optionalString,
  FAL_KEY: optionalString,
  STORAGE_ENDPOINT: optionalString,
  STORAGE_ACCESS_KEY_ID: optionalString,
  STORAGE_SECRET_ACCESS_KEY: optionalString,
  STORAGE_BUCKET: optionalString,
  REDIS_URL: optionalString
});

export const env = envSchema.parse({
  DATABASE_URL: process.env.DATABASE_URL,
  NEXTAUTH_SECRET: process.env.NEXTAUTH_SECRET,
  DEEPSEEK_API_KEY: process.env.DEEPSEEK_API_KEY,
  FAL_KEY: process.env.FAL_KEY,
  STORAGE_ENDPOINT: process.env.STORAGE_ENDPOINT,
  STORAGE_ACCESS_KEY_ID: process.env.STORAGE_ACCESS_KEY_ID,
  STORAGE_SECRET_ACCESS_KEY: process.env.STORAGE_SECRET_ACCESS_KEY,
  STORAGE_BUCKET: process.env.STORAGE_BUCKET,
  REDIS_URL: process.env.REDIS_URL
});

export type Env = z.infer<typeof envSchema>;
