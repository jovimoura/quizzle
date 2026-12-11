import type { FastifyReply, FastifyRequest } from 'fastify';
import { unauthorized } from './http.js';
import { verifyAccessToken } from './jwt.js';

declare module 'fastify' {
  interface FastifyRequest {
    adminId?: string;
  }
}

const BEARER_PATTERN = /^Bearer\s+(\S+)$/i;

// preHandler that requires `Authorization: Bearer <token>` and sets `request.adminId`.
export async function authenticate(request: FastifyRequest, reply: FastifyReply) {
  const header = request.headers.authorization;
  const match = typeof header === 'string' ? BEARER_PATTERN.exec(header) : null;
  const token = match?.[1];
  const adminId = token ? verifyAccessToken(token) : null;

  if (!adminId) {
    const response = unauthorized({ error: 'Não autenticado.' });
    return reply.status(response.statusCode).send(response.body);
  }

  request.adminId = adminId;
}
