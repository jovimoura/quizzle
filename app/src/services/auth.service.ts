import {
  meResponseSchema,
  signInResponseSchema,
  type MeResponse,
  type SignInFormOutput,
  type SignInResponse,
} from "@/contracts/auth"
import { apiFetch } from "@/services/api-client"

/** `POST /auth/signin`. Wrong credentials throw `ApiError` with status 401. */
export async function signIn(input: SignInFormOutput): Promise<SignInResponse> {
  return apiFetch("/auth/signin", {
    method: "POST",
    body: input,
    schema: signInResponseSchema,
  })
}

/** `GET /auth/me`. Requires a stored token. */
export async function getMe(): Promise<MeResponse> {
  return apiFetch("/auth/me", {
    auth: true,
    schema: meResponseSchema,
  })
}
