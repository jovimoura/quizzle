import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { listLeads, type LeadsListParams } from "@/services/admin.service"
import { queryKeys } from "@/hooks/query-keys"

/** Paginated leads list (`GET /admin/leads`). Keeps the previous page while fetching. */
export function useAdminLeads(params: LeadsListParams) {
  return useQuery({
    queryKey: queryKeys.leads(params),
    queryFn: () => listLeads(params),
    placeholderData: keepPreviousData,
  })
}
