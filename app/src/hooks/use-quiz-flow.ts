import { useCallback, useEffect, useMemo, useState } from "react"
import { z } from "zod"
import type { LeadAnswerPayload } from "@/contracts/lead"
import type { QuizQuestion } from "@/contracts/quiz"

const FLOW_STORAGE_KEY = "quizzle.flow"

const flowSchema = z.object({
  answers: z.record(z.string(), z.string()),
  currentIndex: z.number().int().nonnegative(),
})

type FlowState = z.infer<typeof flowSchema>

const EMPTY_FLOW: FlowState = { answers: {}, currentIndex: 0 }

function readFlow(): FlowState {
  try {
    const raw = sessionStorage.getItem(FLOW_STORAGE_KEY)
    if (raw === null) return EMPTY_FLOW
    const parsed = flowSchema.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : EMPTY_FLOW
  } catch {
    return EMPTY_FLOW
  }
}

function writeFlow(flow: FlowState): void {
  try {
    sessionStorage.setItem(FLOW_STORAGE_KEY, JSON.stringify(flow))
  } catch {
    // Storage unavailable (e.g. private mode quota): the flow still works in memory.
  }
}

/** Removes the stored quiz flow (call after a successful submit). Not a hook. */
export function clearQuizFlow(): void {
  try {
    sessionStorage.removeItem(FLOW_STORAGE_KEY)
  } catch {
    // Ignored: nothing to clear if storage is unavailable.
  }
}

/** Drops answers whose question/option no longer exist and clamps the index. */
function sanitizeFlow(state: FlowState, questions: QuizQuestion[] | undefined): FlowState {
  if (!questions) return state

  const optionIdsByQuestion = new Map(
    questions.map((question) => [question.id, new Set(question.options.map((o) => o.id))]),
  )

  const answers: Record<string, string> = {}
  for (const [questionId, optionId] of Object.entries(state.answers)) {
    if (optionIdsByQuestion.get(questionId)?.has(optionId)) {
      answers[questionId] = optionId
    }
  }

  return { answers, currentIndex: clampIndex(state.currentIndex, questions) }
}

function clampIndex(index: number, questions: QuizQuestion[] | undefined): number {
  const max = questions ? Math.max(questions.length - 1, 0) : Number.MAX_SAFE_INTEGER
  return Math.min(Math.max(index, 0), max)
}

export interface QuizFlow {
  answers: Record<string, string>
  currentIndex: number
  select: (questionId: string, optionId: string) => void
  next: () => void
  back: () => void
  goTo: (index: number) => void
  /** True when every question of the loaded quiz has a valid answer. */
  isComplete: () => boolean
  /** Answers in the `POST /leads` format, for the loaded quiz. */
  toAnswersPayload: () => LeadAnswerPayload[]
  reset: () => void
}

/**
 * Quiz progress (answers + current index) persisted in sessionStorage so it survives refresh.
 * Pass `undefined` while the quiz is loading; answers are sanitized once it arrives.
 */
export function useQuizFlow(questions: QuizQuestion[] | undefined): QuizFlow {
  const [stored, setStored] = useState<FlowState>(readFlow)

  const flow = useMemo(() => sanitizeFlow(stored, questions), [stored, questions])

  useEffect(() => {
    writeFlow(flow)
  }, [flow])

  const select = useCallback(
    (questionId: string, optionId: string) => {
      setStored({ ...flow, answers: { ...flow.answers, [questionId]: optionId } })
    },
    [flow],
  )

  const goTo = useCallback(
    (index: number) => {
      setStored({ ...flow, currentIndex: clampIndex(index, questions) })
    },
    [flow, questions],
  )

  const next = useCallback(() => goTo(flow.currentIndex + 1), [goTo, flow.currentIndex])
  const back = useCallback(() => goTo(flow.currentIndex - 1), [goTo, flow.currentIndex])

  const isComplete = useCallback(
    () =>
      questions !== undefined &&
      questions.length > 0 &&
      questions.every((question) => flow.answers[question.id] !== undefined),
    [flow.answers, questions],
  )

  const toAnswersPayload = useCallback((): LeadAnswerPayload[] => {
    if (!questions) return []
    return questions.flatMap((question) => {
      const optionId = flow.answers[question.id]
      return optionId === undefined ? [] : [{ questionId: question.id, optionId }]
    })
  }, [flow.answers, questions])

  const reset = useCallback(() => {
    setStored(EMPTY_FLOW)
    clearQuizFlow()
  }, [])

  return {
    answers: flow.answers,
    currentIndex: flow.currentIndex,
    select,
    next,
    back,
    goTo,
    isComplete,
    toAnswersPayload,
    reset,
  }
}
