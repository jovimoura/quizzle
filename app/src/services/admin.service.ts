import {
  adminLeadDetailResponseSchema,
  adminLeadsListResponseSchema,
  dashboardResponseSchema,
  type AdminLeadDetailResponse,
  type AdminLeadsListResponse,
  type DashboardResponse,
} from "@/contracts/admin"
import type { BandKey } from "@/contracts/common"
import { apiFetch, apiFetchBlob } from "@/services/api-client"

export interface LeadsListParams {
  search?: string
  band?: BandKey
  page?: number
  pageSize?: number
}

export interface LeadsCsvParams {
  search?: string
  band?: BandKey
}

/** `GET /admin/leads`. */
export async function listLeads(params: LeadsListParams): Promise<AdminLeadsListResponse> {
  return apiFetch("/admin/leads", {
    auth: true,
    query: { ...params },
    schema: adminLeadsListResponseSchema,
  })
}

/** `GET /admin/leads/:id`. */
export async function getLead(id: string): Promise<AdminLeadDetailResponse> {
  return apiFetch(`/admin/leads/${encodeURIComponent(id)}`, {
    auth: true,
    schema: adminLeadDetailResponseSchema,
  })
}

/** `GET /admin/dashboard`. */
export async function getDashboard(): Promise<DashboardResponse> {
  return apiFetch("/admin/dashboard", {
    auth: true,
    schema: dashboardResponseSchema,
  })
}

/**
 * `GET /admin/leads/export.csv` with the current search/band filters, then triggers
 * a browser download of the file.
 */
export async function downloadLeadsCsv(params: LeadsCsvParams): Promise<void> {
  const blob = await apiFetchBlob("/admin/leads/export.csv", {
    auth: true,
    query: { ...params },
  })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement("a")
  anchor.href = url
  anchor.download = "leads.csv"
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}
