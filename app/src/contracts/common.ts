import { z } from "zod"

export const uuidSchema = z.uuid()

export const bandKeySchema = z.enum([
  "ponto_de_partida",
  "em_construcao",
  "bom_caminho",
  "reta_final",
])

export type BandKey = z.infer<typeof bandKeySchema>

/** Band keys and labels for UI (filters, badges). Messages are intentionally absent. */
export const RESULT_BANDS: readonly { readonly key: BandKey; readonly label: string }[] = [
  { key: "ponto_de_partida", label: "Ponto de partida" },
  { key: "em_construcao", label: "Em construção" },
  { key: "bom_caminho", label: "Bom caminho" },
  { key: "reta_final", label: "Reta final" },
]

export const apiIssueSchema = z.object({
  path: z.array(z.union([z.string(), z.number()])),
  message: z.string(),
})

export type ApiIssue = z.infer<typeof apiIssueSchema>

/** Shape of every error body returned by the API (CLAUDE.md 5). */
export const apiErrorBodySchema = z.object({
  error: z.string(),
  issues: z.array(apiIssueSchema).optional(),
})

export type ApiErrorBody = z.infer<typeof apiErrorBodySchema>
