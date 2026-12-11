// Request schemas for admin authentication (POST /auth/signin). See CLAUDE.md sections 2.6 and 5.
import { z } from 'zod';
import { leadEmailSchema } from './lead.js';

export const signInSchema = z.object({
  email: leadEmailSchema,
  password: z.string().min(1, 'Informe a senha.'),
});

export type SignInInput = z.infer<typeof signInSchema>;
