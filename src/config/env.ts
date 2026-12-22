import { z } from 'zod'

export const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().default(3012),
    FRONT_ORIGIN: z.string().url().default("http://localhost:3014"),
    DATABASE_URL: z.string().url(),
    JWT_SECRET: z.string().min(1),
    SESSION_COOKIE_NAME: z.string().min(1).default('taskd_session'),
  })
export type Env = z.infer<typeof envSchema>;