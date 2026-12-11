import type { LeadsListParams } from "@/services/admin.service"

/** Centralized TanStack Query keys. */
export const queryKeys = {
  quiz: ["quiz"] as const,
  leads: (params: LeadsListParams) => ["admin", "leads", params] as const,
  lead: (id: string) => ["admin", "lead", id] as const,
  dashboard: ["admin", "dashboard"] as const,
  me: ["auth", "me"] as const,
}
