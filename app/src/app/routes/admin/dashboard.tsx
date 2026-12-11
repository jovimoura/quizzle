import { CalendarDays, CalendarRange, Trophy, Users } from "lucide-react"
import { Link } from "react-router"
import { BandDistributionChart } from "@/components/admin/band-distribution-chart"
import { LeadsPerDayChart } from "@/components/admin/leads-per-day-chart"
import { StatCard } from "@/components/admin/stat-card"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import type { DashboardResponse } from "@/contracts/admin"
import { useDashboard } from "@/hooks/use-dashboard"

/** Admin home: metric cards plus band distribution and daily leads charts. */
export function AdminDashboardPage() {
  const dashboardQuery = useDashboard()

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Visão geral dos leads captados pelo quiz.</p>
      </div>

      {dashboardQuery.isPending && <DashboardSkeleton />}

      {dashboardQuery.isError && (
        <Card>
          <CardContent className="flex flex-col items-start gap-3">
            <p className="text-sm text-muted-foreground">Não foi possível carregar o dashboard.</p>
            <Button
              variant="outline"
              className="h-11 md:h-8"
              onClick={() => {
                void dashboardQuery.refetch()
              }}
            >
              Tentar novamente
            </Button>
          </CardContent>
        </Card>
      )}

      {dashboardQuery.data && <DashboardContent data={dashboardQuery.data} />}
    </div>
  )
}

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Carregando dashboard">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-24 w-full rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {Array.from({ length: 2 }, (_, index) => (
          <Skeleton key={index} className="h-80 w-full rounded-2xl" />
        ))}
      </div>
    </div>
  )
}

interface DashboardContentProps {
  data: DashboardResponse
}

/** Metric cards and charts. Derives the card values from the API data (no extra fields). */
function DashboardContent({ data }: DashboardContentProps) {
  const { total, byBand, byDay } = data

  const last30Days = byDay.reduce((sum, day) => sum + day.count, 0)
  // The last item of byDay is today (America/Sao_Paulo), as defined by the API.
  const leadsToday = byDay[byDay.length - 1]?.count ?? 0
  const topBand = total === 0
    ? undefined
    : byBand.reduce<(typeof byBand)[number] | undefined>(
        (best, band) => (best === undefined || band.count > best.count ? band : best),
        undefined,
      )

  return (
    <>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Total de leads" value={total} icon={Users} />
        <StatCard label="Leads hoje" value={leadsToday} icon={CalendarDays} />
        <StatCard label="Últimos 30 dias" value={last30Days} icon={CalendarRange} />
        <StatCard
          label="Faixa mais frequente"
          value={topBand?.bandLabel ?? "—"}
          icon={Trophy}
          hint={topBand ? `${topBand.count} ${topBand.count === 1 ? "lead" : "leads"}` : undefined}
        />
      </div>

      {total === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <p className="font-medium">Ainda não há leads</p>
            <p className="text-sm text-muted-foreground">
              Os gráficos aparecem assim que o primeiro lead for captado.
            </p>
            <Link
              to="/admin/leads"
              className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline-offset-4 hover:underline md:min-h-0"
            >
              Ver lista de leads
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <BandDistributionChart data={byBand} />
          <LeadsPerDayChart data={byDay} />
        </div>
      )}
    </>
  )
}
