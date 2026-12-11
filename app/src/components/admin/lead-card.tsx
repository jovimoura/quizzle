import { BandBadge } from "@/components/admin/band-badge"
import type { AdminLeadItem } from "@/contracts/admin"
import { formatDateTime, formatPhone } from "@/lib/format"

interface LeadCardProps {
  lead: AdminLeadItem
  onSelect: (id: string) => void
}

/** Mobile (below md) representation of a lead. The whole card is a button with a 44px+ target. */
export function LeadCard({ lead, onSelect }: LeadCardProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(lead.id)}
      className="flex min-h-11 w-full flex-col gap-2 rounded-2xl border bg-card p-4 text-left transition-colors hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:outline-none"
    >
      <span className="flex items-start justify-between gap-3">
        <span className="font-medium break-words">{lead.name}</span>
        <BandBadge band={lead.band} label={lead.bandLabel} />
      </span>
      <span className="truncate text-sm text-muted-foreground">{lead.email}</span>
      <span className="flex items-center justify-between gap-3 text-sm">
        <span className="whitespace-nowrap">{formatPhone(lead.phone)}</span>
        <span className="font-semibold tabular-nums">{lead.score}/100</span>
      </span>
      <span className="text-xs text-muted-foreground">
        {formatDateTime(lead.createdAt)}
      </span>
    </button>
  )
}
