import type { FastifyInstance } from 'fastify';
import { and, eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { findActiveQuiz } from '../db/queries.js';
import { leadAnswers, leads } from '../db/schema.js';
import { type CreateLeadInput, createLeadSchema } from '../schemas/lead.js';
import { badRequest, created, notFound, ok } from '../utils/http.js';
import { calculateScore, getBand, type ResultBandResult } from '../utils/scoring.js';
import { serializeLeadResult } from '../utils/serializers.js';

type QuizContent = NonNullable<Awaited<ReturnType<typeof findActiveQuiz>>>;
type QuizQuestion = QuizContent['questions'][number];
type QuizOption = QuizQuestion['options'][number];

type ResolvedAnswer = {
  questionId: string;
  questionPosition: number;
  questionText: string;
  optionId: string;
  optionText: string;
  weight: number;
  maxWeight: number;
};

type ResolveAnswersResult =
  | { ok: true; answers: ResolvedAnswer[] }
  | { ok: false; message: string };

const TOO_MANY_REQUESTS_MESSAGE = 'Muitas tentativas. Aguarde um minuto.';

// Checks that every answer points to an existing question/option pair and that all questions are answered once.
// Answers are returned in question position order, with snapshot data for lead_answers.
function resolveAnswers(quiz: QuizContent, submitted: CreateLeadInput['answers']): ResolveAnswersResult {
  const selectedByQuestionId = new Map<string, QuizOption>();

  for (const answer of submitted) {
    const question = quiz.questions.find((candidate) => candidate.id === answer.questionId);
    if (!question) {
      return { ok: false, message: 'Pergunta inválida.' };
    }

    const option = question.options.find((candidate) => candidate.id === answer.optionId);
    if (!option) {
      return { ok: false, message: 'Alternativa inválida para a pergunta.' };
    }

    selectedByQuestionId.set(question.id, option);
  }

  if (selectedByQuestionId.size !== quiz.questions.length) {
    return { ok: false, message: 'Responda todas as perguntas antes de enviar.' };
  }

  const answers: ResolvedAnswer[] = [];
  for (const question of quiz.questions) {
    const option = selectedByQuestionId.get(question.id);
    if (!option) {
      return { ok: false, message: 'Responda todas as perguntas antes de enviar.' };
    }

    answers.push({
      questionId: question.id,
      questionPosition: question.position,
      questionText: question.text,
      optionId: option.id,
      optionText: option.text,
      weight: option.weight,
      maxWeight: question.options.reduce((max, candidate) => Math.max(max, candidate.weight), 0),
    });
  }

  return { ok: true, answers };
}

export async function leadRoutes(app: FastifyInstance): Promise<void> {
  app.post(
    '/leads',
    {
      config: {
        rateLimit: {
          max: 5,
          timeWindow: '1 minute',
          errorResponseBuilder: () => ({ statusCode: 429, message: TOO_MANY_REQUESTS_MESSAGE }),
        },
      },
    },
    async (request, reply) => {
      const parsed = createLeadSchema.safeParse(request.body);

      if (!parsed.success) {
        const response = badRequest({ error: 'Dados inválidos.', issues: parsed.error.issues });
        return reply.status(response.statusCode).send(response.body);
      }

      const input = parsed.data;
      const quiz = await findActiveQuiz();

      if (!quiz) {
        const response = notFound({ error: 'Quiz não encontrado.' });
        return reply.status(response.statusCode).send(response.body);
      }

      const resolution = resolveAnswers(quiz, input.answers);

      if (!resolution.ok) {
        const response = badRequest({ error: resolution.message });
        return reply.status(response.statusCode).send(response.body);
      }

      const { answers } = resolution;
      const score = calculateScore({
        chosenWeights: answers.map((answer) => answer.weight),
        maxWeightsPerQuestion: answers.map((answer) => answer.maxWeight),
      });
      const band: ResultBandResult = getBand(score);
      const updatedAt = new Date();

      const saved = await db.transaction(async (tx) => {
        const [existing] = await tx
          .select({ id: leads.id })
          .from(leads)
          .where(and(eq(leads.quizId, quiz.id), eq(leads.email, input.email)))
          .limit(1);

        const leadData = {
          name: input.name,
          phone: input.phone,
          score,
          band: band.key,
          updatedAt,
        };

        // Atomic upsert: concurrent submissions with the same e-mail never hit the UNIQUE constraint.
        const [upserted] = await tx
          .insert(leads)
          .values({ quizId: quiz.id, email: input.email, ...leadData })
          .onConflictDoUpdate({ target: [leads.quizId, leads.email], set: leadData })
          .returning({ id: leads.id });

        if (!upserted) {
          throw new Error('Falha ao salvar o lead.');
        }

        const leadId = upserted.id;
        const isNew = !existing;

        await tx.delete(leadAnswers).where(eq(leadAnswers.leadId, leadId));

        await tx.insert(leadAnswers).values(
          answers.map((answer) => ({
            leadId,
            questionId: answer.questionId,
            optionId: answer.optionId,
            questionPosition: answer.questionPosition,
            questionText: answer.questionText,
            optionText: answer.optionText,
            weight: answer.weight,
          })),
        );

        return { leadId, isNew };
      });

      const result = serializeLeadResult({
        leadId: saved.leadId,
        score,
        band,
        answers: answers.map((answer) => ({
          questionId: answer.questionId,
          question: answer.questionText,
          option: answer.optionText,
        })),
      });

      const response = saved.isNew ? created({ result }) : ok({ result });
      return reply.status(response.statusCode).send(response.body);
    },
  );
}
