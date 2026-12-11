import { BandBadge } from "@/components/admin/band-badge"
import type { AdminLeadItem } from "@/contracts/admin"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatDateTime, formatPhone } from "@/lib/format"

interface LeadsTableProps {
  leads: AdminLeadItem[]
  onSelect: (id: string) => void
}

/** Desktop leads table (md and up). Rows open the detail sheet on click or Enter. */
export function LeadsTable({ leads, onSelect }: LeadsTableProps) {
  return (
    <div className="hidden md:block">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nome</TableHead>
            <TableHead>E-mail</TableHead>
            <TableHead>Telefone</TableHead>
            <TableHead>Pontuação</TableHead>
            <TableHead>Faixa</TableHead>
            <TableHead>Cadastro</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {leads.map((lead) => (
            <TableRow
              key={lead.id}
              tabIndex={0}
              onClick={() => onSelect(lead.id)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault()
                  onSelect(lead.id)
                }
              }}
              className="cursor-pointer outline-none hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/30"
            >
              <TableCell className="font-medium">{lead.name}</TableCell>
              <TableCell>{lead.email}</TableCell>
              <TableCell className="whitespace-nowrap">
                {formatPhone(lead.phone)}
              </TableCell>
              <TableCell className="tabular-nums">{lead.score}/100</TableCell>
              <TableCell>
                <BandBadge band={lead.band} label={lead.bandLabel} />
              </TableCell>
              <TableCell className="whitespace-nowrap">
                {formatDateTime(lead.createdAt)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
