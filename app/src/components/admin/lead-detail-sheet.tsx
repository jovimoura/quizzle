import { BandBadge } from "@/components/admin/band-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import type { AdminLeadDetail } from "@/contracts/admin"
import { useAdminLead } from "@/hooks/use-admin-lead"
import { formatDateTime, formatPhone } from "@/lib/format"
import { ApiError } from "@/services/api-client"

interface LeadDetailSheetProps {
  /** Lead to show. The sheet is open while this is set. */
  leadId: string | null
  onClose: () => void
}

/** Drawer with a lead's contact data and every answer. Controlled by `?lead=<id>` in the page. */
export function LeadDetailSheet({ leadId, onClose }: LeadDetailSheetProps) {
  const query = useAdminLead(leadId)
  const lead = query.data?.lead

  return (
    <Sheet
      open={leadId !== null}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>{lead?.name ?? "Detalhes do lead"}</SheetTitle>
          <SheetDescription>Contato, pontuação e respostas.</SheetDescription>
        </SheetHeader>

        <div className="flex flex-col gap-6 px-6 pb-6">
          <DetailContent
            isPending={leadId !== null && query.isPending}
            isError={query.isError}
            error={query.error}
            lead={lead}
            onRetry={() => {
              void query.refetch()
            }}
          />
        </div>
      </SheetContent>
    </Sheet>
  )
}

interface DetailContentProps {
  isPending: boolean
  isError: boolean
  error: Error | null
  lead: AdminLeadDetail | undefined
  onRetry: () => void
}

function DetailContent({
  isPending,
  isError,
  error,
  lead,
  onRetry,
}: DetailContentProps) {
  if (isPending) {
    return (
      <div className="flex flex-col gap-4" aria-busy="true">
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    )
  }

  if (isError) {
    if (error instanceof ApiError && error.status === 404) {
      return <p className="text-sm text-muted-foreground">Lead não encontrado.</p>
    }
    return (
      <div className="flex flex-col items-start gap-3">
        <p className="text-sm text-muted-foreground">
          Não foi possível carregar este lead.
        </p>
        <Button variant="outline" className="h-11 md:h-8" onClick={onRetry}>
          Tentar novamente
        </Button>
      </div>
    )
  }

  if (!lead) return null

  const phoneDigits = lead.phone.replace(/\D/g, "")

  return (
    <>
      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <dt className="text-xs text-muted-foreground">E-mail</dt>
          <dd>
            <a
              href={`mailto:${lead.email}`}
              className="break-all text-primary underline-offset-4 hover:underline"
            >
              {lead.email}
            </a>
          </dd>
        </div>

        <div className="flex flex-col gap-1">
          <dt className="text-xs text-muted-foreground">Telefone</dt>
          <dd className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <a
              href={`tel:+55${phoneDigits}`}
              className="text-primary underline-offset-4 hover:underline"
            >
              {formatPhone(lead.phone)}
            </a>
            <a
              href={`https://wa.me/55${phoneDigits}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-primary underline-offset-4 hover:underline"
            >
              WhatsApp
            </a>
          </dd>
        </div>

        <div className="flex flex-col gap-1">
          <dt className="text-xs text-muted-foreground">Pontuação</dt>
          <dd className="flex flex-wrap items-center gap-2">
            <span className="font-semibold tabular-nums">{lead.score}/100</span>
            <BandBadge band={lead.band} label={lead.bandLabel} />
          </dd>
        </div>

        <div className="flex flex-col gap-1">
          <dt className="text-xs text-muted-foreground">Cadastro</dt>
          <dd className="text-sm">{formatDateTime(lead.createdAt)}</dd>
        </div>

        <div className="flex flex-col gap-1">
          <dt className="text-xs text-muted-foreground">Última atualização</dt>
          <dd className="text-sm">{formatDateTime(lead.updatedAt)}</dd>
        </div>
      </dl>

      <section aria-labelledby="lead-answers-title" className="flex flex-col gap-3">
        <h3 id="lead-answers-title" className="text-sm font-semibold">
          Respostas
        </h3>

        {lead.answers.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nenhuma resposta registrada.
          </p>
        ) : (
          <ol className="flex flex-col gap-3">
            {lead.answers.map((answer) => (
              <li
                key={answer.position}
                className="flex items-start gap-3 rounded-xl border p-3"
              >
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium">
                  {answer.position}
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <p className="text-sm font-semibold">{answer.question}</p>
                  <p className="text-sm text-muted-foreground">{answer.option}</p>
                </div>
                <Badge variant="secondary" className="shrink-0">
                  {answer.weight} pts
                </Badge>
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  )
}
