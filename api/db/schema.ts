import { relations, sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';

export const RESULT_BAND_VALUES = [
  'ponto_de_partida',
  'em_construcao',
  'bom_caminho',
  'reta_final',
] as const;

export type ResultBand = (typeof RESULT_BAND_VALUES)[number];

export const resultBandEnum = pgEnum('result_band', RESULT_BAND_VALUES);

export const admins = pgTable('admins', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const quizzes = pgTable('quizzes', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  description: text('description'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const questions = pgTable(
  'questions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    quizId: uuid('quiz_id')
      .notNull()
      .references(() => quizzes.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    text: text('text').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [unique('questions_quiz_id_position_unique').on(table.quizId, table.position)],
);

export const options = pgTable(
  'options',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    questionId: uuid('question_id')
      .notNull()
      .references(() => questions.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    text: text('text').notNull(),
    weight: integer('weight').notNull(),
  },
  (table) => [
    unique('options_question_id_position_unique').on(table.questionId, table.position),
    check('options_weight_check', sql`${table.weight} >= 0 AND ${table.weight} <= 12`),
  ],
);

export const leads = pgTable(
  'leads',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    quizId: uuid('quiz_id')
      .notNull()
      .references(() => quizzes.id),
    name: text('name').notNull(),
    email: text('email').notNull(),
    phone: text('phone').notNull(),
    score: integer('score').notNull(),
    band: resultBandEnum('band').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique('leads_quiz_id_email_unique').on(table.quizId, table.email),
    check('leads_score_check', sql`${table.score} >= 0 AND ${table.score} <= 100`),
    index('leads_created_at_idx').on(table.createdAt),
    index('leads_band_idx').on(table.band),
  ],
);

export const leadAnswers = pgTable(
  'lead_answers',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    leadId: uuid('lead_id')
      .notNull()
      .references(() => leads.id, { onDelete: 'cascade' }),
    questionId: uuid('question_id').references(() => questions.id, { onDelete: 'set null' }),
    optionId: uuid('option_id').references(() => options.id, { onDelete: 'set null' }),
    questionPosition: integer('question_position').notNull(),
    questionText: text('question_text').notNull(),
    optionText: text('option_text').notNull(),
    weight: integer('weight').notNull(),
  },
  (table) => [unique('lead_answers_lead_id_question_id_unique').on(table.leadId, table.questionId)],
);

export const quizzesRelations = relations(quizzes, ({ many }) => ({
  questions: many(questions),
  leads: many(leads),
}));

export const questionsRelations = relations(questions, ({ one, many }) => ({
  quiz: one(quizzes, { fields: [questions.quizId], references: [quizzes.id] }),
  options: many(options),
}));

export const optionsRelations = relations(options, ({ one }) => ({
  question: one(questions, { fields: [options.questionId], references: [questions.id] }),
}));

export const leadsRelations = relations(leads, ({ one, many }) => ({
  quiz: one(quizzes, { fields: [leads.quizId], references: [quizzes.id] }),
  answers: many(leadAnswers),
}));

export const leadAnswersRelations = relations(leadAnswers, ({ one }) => ({
  lead: one(leads, { fields: [leadAnswers.leadId], references: [leads.id] }),
  question: one(questions, { fields: [leadAnswers.questionId], references: [questions.id] }),
  option: one(options, { fields: [leadAnswers.optionId], references: [options.id] }),
}));

export type AdminRow = typeof admins.$inferSelect;
export type QuizRow = typeof quizzes.$inferSelect;
export type QuestionRow = typeof questions.$inferSelect;
export type OptionRow = typeof options.$inferSelect;
export type LeadRow = typeof leads.$inferSelect;
export type LeadAnswerRow = typeof leadAnswers.$inferSelect;
