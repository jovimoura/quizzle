// Request schemas for admin routes (leads listing, detail and export). See CLAUDE.md sections 5 and 2.3.
import { z } from 'zod';
import { RESULT_BAND_KEYS } from '../utils/scoring.js';

const SEARCH_MAX_LENGTH = 120;

const searchFilterSchema = z
  .string()
  .trim()
  .max(SEARCH_MAX_LENGTH, `A busca deve ter no máximo ${SEARCH_MAX_LENGTH} caracteres.`)
  .optional()
  .transform((value) => (value ? value : undefined));

const bandFilterSchema = z.enum(RESULT_BAND_KEYS, { error: 'Faixa inválida.' }).optional();

export const listLeadsQuerySchema = z.object({
  search: searchFilterSchema,
  band: bandFilterSchema,
  page: z.coerce.number().int('A página deve ser um número inteiro.').min(1, 'A página deve ser maior ou igual a 1.').default(1),
  pageSize: z.coerce
    .number()
    .int('O tamanho da página deve ser um número inteiro.')
    .min(1, 'O tamanho da página deve ser entre 1 e 100.')
    .max(100, 'O tamanho da página deve ser entre 1 e 100.')
    .default(20),
});

export const leadIdParamsSchema = z.object({
  id: z.uuid('Identificador de lead inválido.'),
});

export const exportLeadsQuerySchema = z.object({
  search: searchFilterSchema,
  band: bandFilterSchema,
});

export type ListLeadsQuery = z.infer<typeof listLeadsQuerySchema>;
export type LeadIdParams = z.infer<typeof leadIdParamsSchema>;
export type ExportLeadsQuery = z.infer<typeof exportLeadsQuerySchema>;
