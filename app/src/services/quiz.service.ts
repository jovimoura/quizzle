import { getQuizResponseSchema, type Quiz } from "@/contracts/quiz"
import { apiFetch } from "@/services/api-client"

/** `GET /quiz`. Throws `ApiError` (404 when there is no active quiz). */
export async function getQuiz(): Promise<Quiz> {
  const response = await apiFetch("/quiz", { schema: getQuizResponseSchema })
  return response.quiz
}
