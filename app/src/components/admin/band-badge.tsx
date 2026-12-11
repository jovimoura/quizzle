import { Badge } from "@/components/ui/badge"
import type { BandKey } from "@/contracts/common"
import { cn } from "@/lib/utils"

interface BandColor {
  /** Hex for charts (Recharts fills). */
  hex: string
  /** Tailwind classes for the badge background and text. */
  badgeClassName: string
}

/** Fixed colors per result band. Shared with the dashboard charts (F10). */
export const BAND_COLORS: Record<BandKey, BandColor> = {
  ponto_de_partida: {
    hex: "#e11d48",
    badgeClassName: "bg-rose-100 text-rose-800",
  },
  em_construcao: {
    hex: "#d97706",
    badgeClassName: "bg-amber-100 text-amber-800",
  },
  bom_caminho: {
    hex: "#0284c7",
    badgeClassName: "bg-sky-100 text-sky-800",
  },
  reta_final: {
    hex: "#059669",
    badgeClassName: "bg-emerald-100 text-emerald-800",
  },
}

interface BandBadgeProps {
  band: BandKey
  label: string
}

/** Colored badge with the band label (e.g. "Bom caminho"). */
export function BandBadge({ band, label }: BandBadgeProps) {
  return (
    <Badge
      variant="outline"
      className={cn("border-transparent", BAND_COLORS[band].badgeClassName)}
    >
      {label}
    </Badge>
  )
}
