import { z } from "zod"
import { bandKeySchema, uuidSchema } from "./common"

const onlyDigits = (value: string) => value.replace(/\D/g, "")

const nameSchema = z
  .string({ error: "Informe seu nome." })
  .trim()
  .min(3, { error: "O nome deve ter pelo menos 3 caracteres." })
  .max(120, { error: "O nome deve ter no máximo 120 caracteres." })
  .refine((value) => (value.match(/\p{L}/gu) ?? []).length >= 2, {
    error: "Informe um nome válido.",
  })

const emailSchema = z
  .string({ error: "Informe seu e-mail." })
  .trim()
  .toLowerCase()
  .max(254, { error: "O e-mail deve ter no máximo 254 caracteres." })
  .pipe(z.email({ error: "Informe um e-mail válido." }))

/**
 * Input: any phone mask. Output: digits only (10 or 11 digits, valid DDD,
 * and a mobile 9 as the 3rd digit when there are 11 digits).
 */
const phoneSchema = z
  .string({ error: "Informe seu telefone." })
  .transform(onlyDigits)
  .superRefine((digits, ctx) => {
    if (digits.length === 0) {
      ctx.addIssue({ code: "custom", message: "Informe seu telefone." })
      return
    }
    if (digits.length !== 10 && digits.length !== 11) {
      ctx.addIssue({
        code: "custom",
        message: "O telefone deve ter 10 ou 11 dígitos, com DDD.",
      })
      return
    }
    if (!/^[1-9]{2}/.test(digits)) {
      ctx.addIssue({ code: "custom", message: "DDD inválido." })
      return
    }
    if (digits.length === 11 && digits[2] !== "9") {
      ctx.addIssue({
        code: "custom",
        message: "Celular inválido: o 3º dígito deve ser 9.",
      })
    }
  })

/** Lead form (step `/quiz/contato`). Same rules are enforced by the API. */
export const leadFormSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  phone: phoneSchema,
})

export type LeadFormInput = z.input<typeof leadFormSchema>
export type LeadFormOutput = z.output<typeof leadFormSchema>

export const leadAnswerPayloadSchema = z.object({
  questionId: uuidSchema,
  optionId: uuidSchema,
})

/** Body of `POST /leads`. The client never sends scores or weights. */
export const submitLeadPayloadSchema = leadFormSchema.extend({
  answers: z.array(leadAnswerPayloadSchema),
})

export type LeadAnswerPayload = z.infer<typeof leadAnswerPayloadSchema>
export type SubmitLeadPayload = z.output<typeof submitLeadPayloadSchema>

export const leadResultAnswerSchema = z.object({
  questionId: uuidSchema,
  question: z.string(),
  option: z.string(),
})

export const leadResultSchema = z.object({
  leadId: uuidSchema,
  score: z.number().int().min(0).max(100),
  band: bandKeySchema,
  bandLabel: z.string(),
  message: z.string(),
  answers: z.array(leadResultAnswerSchema),
})

/** Response of `POST /leads` (201 created or 200 updated). */
export const submitLeadResponseSchema = z.object({
  result: leadResultSchema,
})

export type LeadResultAnswer = z.infer<typeof leadResultAnswerSchema>
export type LeadResult = z.infer<typeof leadResultSchema>
export type SubmitLeadResponse = z.infer<typeof submitLeadResponseSchema>
