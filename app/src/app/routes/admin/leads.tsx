import { useSearchParams } from "react-router"
import { LeadCard } from "@/components/admin/lead-card"
import { ExportCsvButton } from "@/components/admin/export-csv-button"
import { LeadDetailSheet } from "@/components/admin/lead-detail-sheet"
import { LeadsFilters } from "@/components/admin/leads-filters"
import { PaginationControls } from "@/components/admin/pagination"
import { LeadsTable } from "@/components/admin/leads-table"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import type { AdminLeadItem, LeadsPagination } from "@/contracts/admin"
import { bandKeySchema, uuidSchema, type BandKey } from "@/contracts/common"
import { useAdminLeads } from "@/hooks/use-admin-leads"

const PAGE_SIZE = 20
const POSITIVE_INTEGER = /^[1-9]\d*$/

/** Sets the key when the value is non-empty, otherwise removes it. */
function setOrDelete(params: URLSearchParams, key: string, value: string | undefined) {
  if (value) params.set(key, value)
  else params.delete(key)
}

/** Leads list with filters, pagination and the detail drawer. All list state lives in the URL. */
export function AdminLeadsPage() {
  const [searchParams, setSearchParams] = useSearchParams()

  const search = searchParams.get("search") ?? ""
  const bandResult = bandKeySchema.safeParse(searchParams.get("band"))
  const band: BandKey | undefined = bandResult.success ? bandResult.data : undefined
  const rawPage = searchParams.get("page")
  const page = rawPage !== null && POSITIVE_INTEGER.test(rawPage) ? Number(rawPage) : 1
  const leadResult = uuidSchema.safeParse(searchParams.get("lead"))
  const leadId = leadResult.success ? leadResult.data : null

  const trimmedSearch = search.trim()
  const hasFilters = trimmedSearch !== "" || band !== undefined

  const leadsQuery = useAdminLeads({
    search: trimmedSearch || undefined,
    band,
    page,
    pageSize: PAGE_SIZE,
  })

  const pagination = leadsQuery.data?.pagination
  const leads = leadsQuery.data?.leads ?? []
  const isUpdating = leadsQuery.isFetching && leadsQuery.isPlaceholderData

  function updateParams(
    mutate: (params: URLSearchParams) => void,
    options?: { replace?: boolean },
  ) {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      mutate(next)
      return next
    }, options)
  }

  function handleSearchChange(value: string) {
    updateParams(
      (params) => {
        setOrDelete(params, "search", value)
        params.delete("page")
      },
      { replace: true },
    )
  }

  function handleBandChange(nextBand: BandKey | undefined) {
    updateParams((params) => {
      setOrDelete(params, "band", nextBand)
      params.delete("page")
    })
  }

  function handlePageChange(nextPage: number) {
    updateParams((params) => {
      setOrDelete(params, "page", nextPage > 1 ? String(nextPage) : undefined)
    })
  }

  function handleSelectLead(id: string) {
    updateParams((params) => {
      params.set("lead", id)
    })
  }

  function handleCloseLead() {
    updateParams(
      (params) => {
        params.delete("lead")
      },
      { replace: true },
    )
  }

  function handleClearFilters() {
    updateParams((params) => {
      params.delete("search")
      params.delete("band")
      params.delete("page")
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">Leads</h1>
          {pagination && (
            <p className="text-sm text-muted-foreground">
              {pagination.total === 1
                ? "1 lead cadastrado"
                : `${pagination.total} leads cadastrados`}
            </p>
          )}
        </div>
        <div className="flex gap-2">
          <ExportCsvButton search={trimmedSearch || undefined} band={band} />
        </div>
      </div>

      <LeadsFilters
        search={search}
        band={band}
        onSearchChange={handleSearchChange}
        onBandChange={handleBandChange}
      />

      <LeadsContent
        isPending={leadsQuery.isPending}
        isError={leadsQuery.isError}
        onRetry={() => {
          void leadsQuery.refetch()
        }}
        leads={leads}
        pagination={pagination}
        page={page}
        isUpdating={isUpdating}
        showClearFilters={hasFilters || page > 1}
        onClearFilters={handleClearFilters}
        onPageChange={handlePageChange}
        onSelectLead={handleSelectLead}
      />

      <LeadDetailSheet leadId={leadId} onClose={handleCloseLead} />
    </div>
  )
}

interface LeadsContentProps {
  isPending: boolean
  isError: boolean
  onRetry: () => void
  leads: AdminLeadItem[]
  pagination: LeadsPagination | undefined
  page: number
  isUpdating: boolean
  showClearFilters: boolean
  onClearFilters: () => void
  onPageChange: (page: number) => void
  onSelectLead: (id: string) => void
}

/** Skeleton, error, empty, table + cards and pagination, depending on the query state. */
function LeadsContent({
  isPending,
  isError,
  onRetry,
  leads,
  pagination,
  page,
  isUpdating,
  showClearFilters,
  onClearFilters,
  onPageChange,
  onSelectLead,
}: LeadsContentProps) {
  if (isPending) {
    return (
      <div className="flex flex-col gap-2" aria-busy="true" aria-label="Carregando leads">
        {Array.from({ length: 5 }, (_, index) => (
          <Skeleton key={index} className="h-14 w-full rounded-2xl" />
        ))}
      </div>
    )
  }

  if (isError) {
    return (
      <div className="flex flex-col items-start gap-3 rounded-2xl border p-6">
        <p className="text-sm text-muted-foreground">
          Não foi possível carregar os leads.
        </p>
        <Button variant="outline" className="h-11 md:h-8" onClick={onRetry}>
          Tentar novamente
        </Button>
      </div>
    )
  }

  if (leads.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border p-10 text-center">
        <p className="font-medium">Nenhum lead encontrado</p>
        {showClearFilters && (
          <Button variant="outline" className="h-11 md:h-8" onClick={onClearFilters}>
            Limpar filtros
          </Button>
        )}
      </div>
    )
  }

  return (
    <>
      <LeadsTable leads={leads} onSelect={onSelectLead} />

      <div className="flex flex-col gap-3 md:hidden">
        {leads.map((lead) => (
          <LeadCard key={lead.id} lead={lead} onSelect={onSelectLead} />
        ))}
      </div>

      {pagination && (
        <PaginationControls
          page={page}
          totalPages={pagination.totalPages}
          isUpdating={isUpdating}
          onPageChange={onPageChange}
        />
      )}
    </>
  )
}
