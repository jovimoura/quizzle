import { and, eq, ilike, or, type SQL } from 'drizzle-orm';
import type { ResultBandKey } from '../utils/scoring.js';
import { ACTIVE_QUIZ_SLUG } from '../types/quiz.js';
import { db } from './index.js';
import { leads } from './schema.js';

export type LeadFilterQuery = {
  search?: string;
  band?: ResultBandKey;
};

// Builds the WHERE clause shared by the admin lead listing (and future export/dashboard).
// Search is ILIKE over name OR email; `%`, `_` and `\` in the term are escaped so they match literally.
// Returns undefined when no filter is applied.
export function buildLeadFilters(query: LeadFilterQuery): SQL | undefined {
  const conditions: SQL[] = [];

  const term = query.search?.trim();
  if (term) {
    const escaped = term.replace(/[\\%_]/g, (char) => '\\' + char);
    const pattern = `%${escaped}%`;
    const bySearch = or(ilike(leads.name, pattern), ilike(leads.email, pattern));
    if (bySearch) {
      conditions.push(bySearch);
    }
  }

  if (query.band) {
    conditions.push(eq(leads.band, query.band));
  }

  return conditions.length > 0 ? and(...conditions) : undefined;
}

// Returns the active quiz with questions and options (ordered by position).
// Includes `weight`: for internal use only (scoring). Never send this shape to public routes.
export function findActiveQuiz() {
  return db.query.quizzes.findFirst({
    where: (q, { and, eq }) => and(eq(q.slug, ACTIVE_QUIZ_SLUG), eq(q.isActive, true)),
    with: {
      questions: {
        orderBy: (q, { asc }) => [asc(q.position)],
        with: {
          options: {
            orderBy: (o, { asc }) => [asc(o.position)],
          },
        },
      },
    },
  });
}
