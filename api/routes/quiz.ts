import type { FastifyInstance } from 'fastify';
import { findActiveQuiz } from '../db/queries';
import { notFound, ok } from '../utils/http';
import { serializePublicQuiz } from '../utils/serializers';

export async function quizRoutes(app: FastifyInstance): Promise<void> {
  app.get('/quiz', async (_request, reply) => {
    const quiz = await findActiveQuiz();

    if (!quiz) {
      const response = notFound({ error: 'Quiz não encontrado.' });
      return reply.status(response.statusCode).send(response.body);
    }

    reply.header('Cache-Control', 'public, max-age=60');
    const response = ok({ quiz: serializePublicQuiz(quiz) });
    return reply.status(response.statusCode).send(response.body);
  });
}
