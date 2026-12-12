import { z } from 'zod';
import { SESSION_COOKIE } from '../auth/session-cookie';

export const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().default(3012),
    FRONT_ORIGIN: z.string().url().default("http://localhost:3014"),
    DATABASE_URL: z.string().url(),
    JWT_PUBLIC_KEY: z.string().min(1),
    SESSION_COOKIE_NAME: z.string().min(1),
  })
export type Env = z.infer<typeof envSchema>;