// Request schemas for public lead capture (POST /leads). See CLAUDE.md sections 2.4 and 5.
import { z } from 'zod';
import { isValidBrazilianPhone, normalizePhone } from '../utils/phone.js';

const NAME_MIN_LENGTH = 3;
const NAME_MAX_LENGTH = 120;
const EMAIL_MAX_LENGTH = 254;
const MAX_ANSWERS = 50;

export const leadNameSchema = z
  .string()
  .trim()
  .min(NAME_MIN_LENGTH, 'Informe seu nome completo.')
  .max(NAME_MAX_LENGTH, `O nome deve ter no máximo ${NAME_MAX_LENGTH} caracteres.`)
  .refine((value) => /\p{L}.*\p{L}/u.test(value), 'Informe seu nome completo.');

export const leadEmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email('Informe um e-mail válido.').max(EMAIL_MAX_LENGTH, 'O e-mail deve ter no máximo 254 caracteres.'));

export const leadPhoneSchema = z
  .string()
  .trim()
  .transform(normalizePhone)
  .refine(isValidBrazilianPhone, 'Informe um telefone válido com DDD.');

export const leadAnswerSchema = z.object({
  questionId: z.uuid('Identificador de pergunta inválido.'),
  optionId: z.uuid('Identificador de alternativa inválido.'),
});

export const createLeadSchema = z.object({
  name: leadNameSchema,
  email: leadEmailSchema,
  phone: leadPhoneSchema,
  answers: z
    .array(leadAnswerSchema)
    .min(1, 'Responda ao menos uma pergunta.')
    .max(MAX_ANSWERS, `No máximo ${MAX_ANSWERS} respostas são aceitas.`)
    .superRefine((answers, ctx) => {
      const seenQuestionIds = new Set<string>();

      answers.forEach((answer, index) => {
        if (seenQuestionIds.has(answer.questionId)) {
          ctx.addIssue({
            code: 'custom',
            path: [index, 'questionId'],
            message: 'Cada pergunta deve ser respondida apenas uma vez.',
          });
        }
        seenQuestionIds.add(answer.questionId);
      });
    }),
});

export type CreateLeadInput = z.infer<typeof createLeadSchema>;
