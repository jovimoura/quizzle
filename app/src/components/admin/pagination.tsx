import { Button } from "@/components/ui/button"

interface PaginationControlsProps {
  page: number
  totalPages: number
  /** True while the next page is loading and the previous page is still shown. */
  isUpdating: boolean
  onPageChange: (page: number) => void
}

/** Previous/next pagination with "Página X de Y". */
export function PaginationControls({
  page,
  totalPages,
  isUpdating,
  onPageChange,
}: PaginationControlsProps) {
  const lastPage = Math.max(totalPages, 1)

  return (
    <nav
      aria-label="Paginação"
      className="flex flex-wrap items-center justify-between gap-3 pt-4"
    >
      <p className="text-sm text-muted-foreground" aria-live="polite">
        Página {page} de {lastPage}
        {isUpdating && <span className="ml-2 text-xs">Atualizando…</span>}
      </p>

      <div className="flex gap-2">
        <Button
          variant="outline"
          className="h-11 md:h-8"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Anterior
        </Button>
        <Button
          variant="outline"
          className="h-11 md:h-8"
          disabled={page >= lastPage}
          onClick={() => onPageChange(page + 1)}
        >
          Próxima
        </Button>
      </div>
    </nav>
  )
}
