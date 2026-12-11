import { z } from "zod"
import { bandKeySchema, uuidSchema } from "./common"

const isoDateTimeSchema = z.iso.datetime({ offset: true })

/** Item of `GET /admin/leads`. */
export const adminLeadItemSchema = z.object({
  id: uuidSchema,
  name: z.string(),
  email: z.string(),
  phone: z.string(),
  score: z.number().int().min(0).max(100),
  band: bandKeySchema,
  bandLabel: z.string(),
  createdAt: isoDateTimeSchema,
})

export const leadsPaginationSchema = z.object({
  page: z.number().int(),
  pageSize: z.number().int(),
  total: z.number().int(),
  totalPages: z.number().int(),
})

/** Response of `GET /admin/leads`. */
export const adminLeadsListResponseSchema = z.object({
  leads: z.array(adminLeadItemSchema),
  pagination: leadsPaginationSchema,
})

export const adminLeadAnswerSchema = z.object({
  position: z.number().int(),
  question: z.string(),
  option: z.string(),
  weight: z.number().int(),
})

/** Item of `GET /admin/leads/:id` (adds `updatedAt` and `answers`). */
export const adminLeadDetailSchema = adminLeadItemSchema.extend({
  updatedAt: isoDateTimeSchema,
  answers: z.array(adminLeadAnswerSchema),
})

/** Response of `GET /admin/leads/:id`. */
export const adminLeadDetailResponseSchema = z.object({
  lead: adminLeadDetailSchema,
})

export const dashboardSchema = z.object({
  total: z.number().int(),
  byBand: z.array(
    z.object({
      band: bandKeySchema,
      bandLabel: z.string(),
      count: z.number().int(),
    }),
  ),
  byDay: z.array(
    z.object({
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      count: z.number().int(),
    }),
  ),
})

/** Response of `GET /admin/dashboard`. */
export const dashboardResponseSchema = dashboardSchema

export type AdminLeadItem = z.infer<typeof adminLeadItemSchema>
export type LeadsPagination = z.infer<typeof leadsPaginationSchema>
export type AdminLeadsListResponse = z.infer<typeof adminLeadsListResponseSchema>
export type AdminLeadAnswer = z.infer<typeof adminLeadAnswerSchema>
export type AdminLeadDetail = z.infer<typeof adminLeadDetailSchema>
export type AdminLeadDetailResponse = z.infer<typeof adminLeadDetailResponseSchema>
export type DashboardResponse = z.infer<typeof dashboardResponseSchema>
