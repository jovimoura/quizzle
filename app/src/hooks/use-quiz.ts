import { useQuery } from "@tanstack/react-query"
import { getQuiz } from "@/services/quiz.service"
import { queryKeys } from "@/hooks/query-keys"

const QUIZ_STALE_TIME_MS = 5 * 60 * 1000

/** Loads the active quiz from `GET /quiz`. */
export function useQuiz() {
  return useQuery({
    queryKey: queryKeys.quiz,
    queryFn: () => getQuiz(),
    staleTime: QUIZ_STALE_TIME_MS,
  })
}
