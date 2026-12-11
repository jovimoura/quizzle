import type { ZodType } from "zod"
import { apiErrorBodySchema, type ApiIssue } from "@/contracts/common"
import { clearToken, getToken } from "@/lib/auth-storage"
import { env } from "@/lib/env"

export class ApiError extends Error {
  readonly status: number
  readonly issues: ApiIssue[] | undefined

  constructor(status: number, message: string, issues?: ApiIssue[]) {
    super(message)
    this.name = "ApiError"
    this.status = status
    this.issues = issues
  }
}

type QueryValue = string | number | boolean | null | undefined

interface BaseRequestOptions {
  query?: Record<string, QueryValue>
  /** When true, sends `Authorization: Bearer <token>` and handles 401 as session expiry. */
  auth?: boolean
}

export interface ApiFetchOptions<T> extends BaseRequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"
  body?: unknown
  schema: ZodType<T>
}

export type ApiFetchBlobOptions = BaseRequestOptions

const NETWORK_ERROR_MESSAGE = "Não foi possível conectar. Verifique sua internet."
const UNEXPECTED_ERROR_MESSAGE = "Erro inesperado. Tente novamente."
const INVALID_RESPONSE_MESSAGE = "Resposta inesperada do servidor."

let unauthorizedHandler: (() => void) | undefined

/** Registers the callback (e.g. redirect to `/admin/login`) fired on 401 of authenticated requests. */
export function setUnauthorizedHandler(handler: (() => void) | undefined): void {
  unauthorizedHandler = handler
}

function buildUrl(path: string, query: Record<string, QueryValue> | undefined): string {
  const base = env.VITE_API_URL.replace(/\/+$/, "")
  const url = new URL(`${base}${path}`)
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      // Empty filters are omitted so the API receives only meaningful params.
      if (value === undefined || value === null || value === "") continue
      url.searchParams.set(key, String(value))
    }
  }
  return url.toString()
}

async function send(
  path: string,
  init: { method: string; body?: unknown } & BaseRequestOptions,
): Promise<Response> {
  const headers: Record<string, string> = { Accept: "application/json" }
  if (init.body !== undefined) headers["Content-Type"] = "application/json"
  if (init.auth) {
    const token = getToken()
    if (token) headers.Authorization = `Bearer ${token}`
  }

  let response: Response
  try {
    response = await fetch(buildUrl(path, init.query), {
      method: init.method,
      headers,
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    })
  } catch {
    throw new ApiError(0, NETWORK_ERROR_MESSAGE)
  }

  if (response.ok) return response

  if (response.status === 401 && init.auth) {
    clearToken()
    unauthorizedHandler?.()
  }

  let message = UNEXPECTED_ERROR_MESSAGE
  let issues: ApiIssue[] | undefined
  const errorBody: unknown = await response.json().catch(() => null)
  const parsed = apiErrorBodySchema.safeParse(errorBody)
  if (parsed.success) {
    message = parsed.data.error
    issues = parsed.data.issues
  }
  throw new ApiError(response.status, message, issues)
}

/**
 * Performs a JSON request and validates the response with `schema`.
 * A response that does not match the contract throws `ApiError`.
 */
export async function apiFetch<T>(path: string, options: ApiFetchOptions<T>): Promise<T> {
  const { method = "GET", body, schema, ...rest } = options
  const response = await send(path, { method, body, ...rest })

  const data: unknown = await response.json().catch(() => null)
  const parsed = schema.safeParse(data)
  if (!parsed.success) {
    throw new ApiError(response.status, INVALID_RESPONSE_MESSAGE)
  }
  return parsed.data
}

/** Performs a GET that returns a binary/text body (e.g. CSV export) as a `Blob`. */
export async function apiFetchBlob(path: string, options: ApiFetchBlobOptions = {}): Promise<Blob> {
  const response = await send(path, { method: "GET", ...options })
  return response.blob()
}
