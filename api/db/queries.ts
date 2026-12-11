import { ACTIVE_QUIZ_SLUG } from '../types/quiz';
import { db } from './index';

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
