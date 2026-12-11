import { useState } from "react"
import { useMutation } from "@tanstack/react-query"
import { leadResultSchema, type LeadResult, type SubmitLeadPayload } from "@/contracts/lead"
import { submitLead } from "@/services/leads.service"
import { clearQuizFlow } from "@/hooks/use-quiz-flow"

const RESULT_STORAGE_KEY = "quizzle.result"

function readStoredResult(): LeadResult | null {
  try {
    const raw = sessionStorage.getItem(RESULT_STORAGE_KEY)
    if (raw === null) return null
    const parsed = leadResultSchema.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}

function writeStoredResult(result: LeadResult): void {
  try {
    sessionStorage.setItem(RESULT_STORAGE_KEY, JSON.stringify(result))
  } catch {
    // Storage unavailable: the result page will redirect back to "/".
  }
}

/** Removes the stored result (e.g. "Refazer o quiz"). Not a hook. */
export function clearStoredResult(): void {
  try {
    sessionStorage.removeItem(RESULT_STORAGE_KEY)
  } catch {
    // Ignored: nothing to clear if storage is unavailable.
  }
}

/**
 * Result of the last successful submit, read once from sessionStorage and validated.
 * Returns `null` when there is no valid result.
 */
export function useStoredResult(): LeadResult | null {
  const [result] = useState<LeadResult | null>(readStoredResult)
  return result
}

/** `POST /leads`. On success stores the result and clears the quiz flow. */
export function useSubmitLead() {
  return useMutation({
    mutationFn: (payload: SubmitLeadPayload) => submitLead(payload),
    onSuccess: (response) => {
      writeStoredResult(response.result)
      clearQuizFlow()
    },
  })
}
