import {
  submitLeadResponseSchema,
  type SubmitLeadPayload,
  type SubmitLeadResponse,
} from "@/contracts/lead"
import { apiFetch } from "@/services/api-client"

/** `POST /leads`. Resolves with the result (201 created or 200 updated by e-mail). */
export async function submitLead(input: SubmitLeadPayload): Promise<SubmitLeadResponse> {
  return apiFetch("/leads", {
    method: "POST",
    body: input,
    schema: submitLeadResponseSchema,
  })
}
