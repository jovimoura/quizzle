import { z } from "zod"
import { uuidSchema } from "./common"

export const adminSchema = z.object({
  id: uuidSchema,
  name: z.string(),
  email: z.string(),
})

/** Sign-in form (`/admin/login`). */
export const signInFormSchema = z.object({
  email: z
    .string({ error: "Informe seu e-mail." })
    .trim()
    .min(1, { error: "Informe seu e-mail." })
    .pipe(z.email({ error: "Informe um e-mail válido." })),
  password: z
    .string({ error: "Informe sua senha." })
    .min(1, { error: "Informe sua senha." }),
})

export type SignInFormInput = z.input<typeof signInFormSchema>
export type SignInFormOutput = z.output<typeof signInFormSchema>

/** Response of `POST /auth/signin`. */
export const signInResponseSchema = z.object({
  accessToken: z.string(),
  admin: adminSchema,
})

/** Response of `GET /auth/me`. */
export const meResponseSchema = z.object({
  admin: adminSchema,
})

export type Admin = z.infer<typeof adminSchema>
export type SignInResponse = z.infer<typeof signInResponseSchema>
export type MeResponse = z.infer<typeof meResponseSchema>
