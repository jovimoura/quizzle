import { useQuery } from "@tanstack/react-query"
import { getLead } from "@/services/admin.service"
import { queryKeys } from "@/hooks/query-keys"

/** Lead detail (`GET /admin/leads/:id`). Disabled while `id` is missing. */
export function useAdminLead(id: string | null | undefined) {
  const leadId = id ?? ""

  return useQuery({
    queryKey: queryKeys.lead(leadId),
    queryFn: () => getLead(leadId),
    enabled: leadId.length > 0,
  })
}
