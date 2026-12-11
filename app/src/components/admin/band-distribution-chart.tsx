import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { BAND_COLORS } from "@/components/admin/band-badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { DashboardResponse } from "@/contracts/admin"

interface BandDistributionChartProps {
  data: DashboardResponse["byBand"]
}

/** Horizontal bars with the number of leads per result band. Colors match the band badges. */
export function BandDistributionChart({ data }: BandDistributionChartProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Leads por faixa</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, bottom: 4, left: 8 }}>
            <CartesianGrid horizontal={false} strokeDasharray="3 3" />
            <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} />
            <YAxis
              type="category"
              dataKey="bandLabel"
              width={120}
              tickLine={false}
              axisLine={false}
              fontSize={12}
            />
            <Tooltip
              cursor={{ fill: "transparent" }}
              formatter={(value) => `${value} ${value === 1 ? "lead" : "leads"}`}
            />
            <Bar dataKey="count" radius={[0, 6, 6, 0]}>
              {data.map((entry) => (
                <Cell key={entry.band} fill={BAND_COLORS[entry.band].hex} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
