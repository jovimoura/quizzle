import { z } from "zod"
import { uuidSchema } from "./common"

export const quizOptionSchema = z.object({
  id: uuidSchema,
  position: z.number().int(),
  text: z.string(),
})

export const quizQuestionSchema = z.object({
  id: uuidSchema,
  position: z.number().int(),
  text: z.string(),
  options: z.array(quizOptionSchema),
})

export const quizSchema = z.object({
  id: uuidSchema,
  title: z.string(),
  description: z.string().nullable(),
  questions: z.array(quizQuestionSchema),
})

/** Response of `GET /quiz`. Never contains `weight`. */
export const getQuizResponseSchema = z.object({
  quiz: quizSchema,
})

export type QuizOption = z.infer<typeof quizOptionSchema>
export type QuizQuestion = z.infer<typeof quizQuestionSchema>
export type Quiz = z.infer<typeof quizSchema>
export type GetQuizResponse = z.infer<typeof getQuizResponseSchema>
