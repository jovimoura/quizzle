import { useMutation } from "@tanstack/react-query"
import { Download, LoaderCircle } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import type { BandKey } from "@/contracts/common"
import { ApiError } from "@/services/api-client"
import { downloadLeadsCsv } from "@/services/admin.service"

const UNEXPECTED_ERROR_MESSAGE = "Não foi possível exportar o CSV. Tente novamente."

interface ExportCsvButtonProps {
  /** Same search term sent to the leads list, so the export respects the current filters. */
  search?: string
  /** Same band filter sent to the leads list. */
  band?: BandKey
}

/** Downloads the leads CSV with the current filters. */
export function ExportCsvButton({ search, band }: ExportCsvButtonProps) {
  const mutation = useMutation({
    mutationFn: () => downloadLeadsCsv({ search, band }),
    onSuccess: () => {
      toast.success("CSV exportado.")
    },
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : UNEXPECTED_ERROR_MESSAGE)
    },
  })

  const isExporting = mutation.isPending

  return (
    <Button
      variant="outline"
      className="h-11 md:h-8"
      onClick={() => mutation.mutate()}
      disabled={isExporting}
      aria-busy={isExporting}
    >
      {isExporting ? (
        <LoaderCircle className="animate-spin" aria-hidden="true" />
      ) : (
        <Download aria-hidden="true" />
      )}
      {isExporting ? "Exportando..." : "Exportar CSV"}
    </Button>
  )
}
