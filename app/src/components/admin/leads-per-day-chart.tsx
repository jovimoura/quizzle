import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { DashboardResponse } from "@/contracts/admin"

/** Primary color (matches `--primary` in index.css) as a hex value for SVG attributes. */
const PRIMARY_HEX = "#6d4fe0"
const GRADIENT_ID = "leads-per-day-gradient"

/** Splits a 'YYYY-MM-DD' string without going through Date, so no timezone shift happens. */
function splitIsoDate(isoDate: string): { day: string; month: string; year: string } {
  const [year = "", month = "", day = ""] = isoDate.split("-")
  return { day, month, year }
}

function formatShortDate(isoDate: string): string {
  const { day, month } = splitIsoDate(isoDate)
  return `${day}/${month}`
}

function formatFullDate(isoDate: string): string {
  const { day, month, year } = splitIsoDate(isoDate)
  return `${day}/${month}/${year}`
}

interface LeadsPerDayChartProps {
  data: DashboardResponse["byDay"]
}

/** Area chart with the number of leads per day over the last 30 days. */
export function LeadsPerDayChart({ data }: LeadsPerDayChartProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Leads por dia (últimos 30 dias)</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={260}>
          <AreaChart data={data} margin={{ top: 4, right: 16, bottom: 4, left: 0 }}>
            <defs>
              <linearGradient id={GRADIENT_ID} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={PRIMARY_HEX} stopOpacity={0.4} />
                <stop offset="95%" stopColor={PRIMARY_HEX} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis
              dataKey="date"
              tickFormatter={formatShortDate}
              tickLine={false}
              axisLine={false}
              fontSize={12}
              minTickGap={16}
            />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} width={32} />
            <Tooltip
              labelFormatter={(label) => formatFullDate(String(label))}
              formatter={(value) => `${value} ${value === 1 ? "lead" : "leads"}`}
            />
            <Area
              type="monotone"
              dataKey="count"
              name="Leads"
              stroke={PRIMARY_HEX}
              strokeWidth={2}
              fill={`url(#${GRADIENT_ID})`}
            />
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
