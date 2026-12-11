import { useQuery } from "@tanstack/react-query"
import { getDashboard } from "@/services/admin.service"
import { queryKeys } from "@/hooks/query-keys"

/** Dashboard metrics (`GET /admin/dashboard`). */
export function useDashboard() {
  return useQuery({
    queryKey: queryKeys.dashboard,
    queryFn: () => getDashboard(),
  })
}
