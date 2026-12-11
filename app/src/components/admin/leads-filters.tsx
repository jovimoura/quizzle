import { useEffect, useRef, useState } from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { RESULT_BANDS, bandKeySchema, type BandKey } from "@/contracts/common"
import { useDebouncedValue } from "@/hooks/use-debounced-value"

const ALL_BANDS_VALUE = "all"

const BAND_ITEMS = [
  { value: ALL_BANDS_VALUE, label: "Todas as faixas" },
  ...RESULT_BANDS.map((band) => ({ value: band.key, label: band.label })),
]

interface LeadsFiltersProps {
  search: string
  band: BandKey | undefined
  onSearchChange: (search: string) => void
  onBandChange: (band: BandKey | undefined) => void
}

/**
 * Search input (local draft, committed to the URL after 300ms) and band select.
 * The URL is the source of truth; the draft only resyncs when the URL changes from outside.
 */
export function LeadsFilters({
  search,
  band,
  onSearchChange,
  onBandChange,
}: LeadsFiltersProps) {
  const [draft, setDraft] = useState(search)
  const [prevSearch, setPrevSearch] = useState(search)
  const debouncedDraft = useDebouncedValue(draft, 300)

  // Resync the draft when the URL changes outside this input (clear filters, back/forward).
  if (search !== prevSearch) {
    setPrevSearch(search)
    if (search !== debouncedDraft) setDraft(search)
  }

  // Latest props for the commit effect, so it only runs when the debounced draft changes.
  const latest = useRef({ search, onSearchChange })
  useEffect(() => {
    latest.current = { search, onSearchChange }
  })

  useEffect(() => {
    if (debouncedDraft !== latest.current.search) {
      latest.current.onSearchChange(debouncedDraft)
    }
  }, [debouncedDraft])

  function handleBandChange(value: string | null) {
    if (value === null || value === ALL_BANDS_VALUE) {
      onBandChange(undefined)
      return
    }
    const parsed = bandKeySchema.safeParse(value)
    if (parsed.success) onBandChange(parsed.data)
  }

  return (
    <div className="grid gap-3 sm:grid-cols-[1fr_14rem]">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="leads-search">Buscar</Label>
        <Input
          id="leads-search"
          type="search"
          autoComplete="off"
          placeholder="Nome ou e-mail"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          className="h-10 sm:h-8"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="leads-band">Faixa</Label>
        <Select
          items={BAND_ITEMS}
          value={band ?? ALL_BANDS_VALUE}
          onValueChange={handleBandChange}
        >
          <SelectTrigger id="leads-band" className="h-10 w-full sm:h-8">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {BAND_ITEMS.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}
