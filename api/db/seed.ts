import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { env } from '../utils/env.js';
import { admins, db, options, questions, quizzes } from './index.js';
import { quizSeed } from './seed-data.js';

const EXPECTED_MAX_SCORE = 100;
const BCRYPT_ROUNDS = 10;
const RESET_FLAG = '--reset';

function assertMaxScoreIsExpected(): void {
  const maxScore = quizSeed.questions.reduce((total, question) => {
    const maxWeight = Math.max(...question.options.map((option) => option.weight));
    return total + maxWeight;
  }, 0);

  if (maxScore !== EXPECTED_MAX_SCORE) {
    throw new Error(
      `Soma dos pesos máximos deve ser ${EXPECTED_MAX_SCORE}, mas é ${maxScore}. Verifique seed-data.ts.`,
    );
  }
}

async function seedQuiz(reset: boolean): Promise<void> {
  const now = new Date();

  const [quiz] = await db
    .insert(quizzes)
    .values({
      slug: quizSeed.slug,
      title: quizSeed.title,
      description: quizSeed.description,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: quizzes.slug,
      set: {
        title: quizSeed.title,
        description: quizSeed.description,
        updatedAt: now,
      },
    })
    .returning({ id: quizzes.id });

  if (!quiz) {
    throw new Error('Não foi possível criar ou atualizar o quiz.');
  }

  console.log(`[seed] Quiz "${quizSeed.slug}" criado ou atualizado.`);

  const existingQuestions = await db
    .select({ id: questions.id })
    .from(questions)
    .where(eq(questions.quizId, quiz.id))
    .limit(1);

  const hasQuestions = existingQuestions.length > 0;

  if (hasQuestions && !reset) {
    console.log('[seed] Perguntas já existem. Criação ignorada (use --reset para recriar).');
    return;
  }

  await db.transaction(async (tx) => {
    if (hasQuestions) {
      // Options are removed by cascade; lead_answers keep snapshots with question_id set to null.
      await tx.delete(questions).where(eq(questions.quizId, quiz.id));
      console.log('[seed] Perguntas anteriores removidas (--reset).');
    }

    for (const [questionIndex, question] of quizSeed.questions.entries()) {
      const [createdQuestion] = await tx
        .insert(questions)
        .values({
          quizId: quiz.id,
          position: questionIndex + 1,
          text: question.text,
        })
        .returning({ id: questions.id });

      if (!createdQuestion) {
        throw new Error(`Não foi possível criar a pergunta ${questionIndex + 1}.`);
      }

      await tx.insert(options).values(
        question.options.map((option, optionIndex) => ({
          questionId: createdQuestion.id,
          position: optionIndex + 1,
          text: option.text,
          weight: option.weight,
        })),
      );
    }
  });

  console.log(`[seed] ${quizSeed.questions.length} perguntas criadas com alternativas.`);
}

async function seedAdmin(): Promise<void> {
  if (!env.ADMIN_PASSWORD) {
    throw new Error('ADMIN_PASSWORD é obrigatória para criar o admin no seed (mín. 8 caracteres).');
  }

  const email = env.ADMIN_EMAIL.trim().toLowerCase();
  const passwordHash = await bcrypt.hash(env.ADMIN_PASSWORD, BCRYPT_ROUNDS);

  const existingAdmins = await db
    .select({ id: admins.id })
    .from(admins)
    .where(eq(admins.email, email))
    .limit(1);

  await db
    .insert(admins)
    .values({ name: env.ADMIN_NAME, email, passwordHash })
    .onConflictDoUpdate({
      target: admins.email,
      set: { name: env.ADMIN_NAME, passwordHash },
    });

  console.log(
    existingAdmins.length > 0
      ? `[seed] Admin ${email} atualizado.`
      : `[seed] Admin ${email} criado.`,
  );
}

async function main(): Promise<void> {
  assertMaxScoreIsExpected();

  const reset = process.argv.includes(RESET_FLAG);

  await seedQuiz(reset);
  await seedAdmin();
}

main()
  .then(() => {
    console.log('[seed] Concluído.');
    process.exit(0);
  })
  .catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[seed] Falhou: ${message}`);
    process.exit(1);
  });
