import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { db } from '../db/index.js';
import { admins } from '../db/schema.js';
import { signInSchema } from '../schemas/auth.js';
import { authenticate } from '../utils/auth-hook.js';
import { badRequest, ok, unauthorized } from '../utils/http.js';
import { signAccessToken } from '../utils/jwt.js';
import { serializeAdmin } from '../utils/serializers.js';

const INVALID_CREDENTIALS_MESSAGE = 'E-mail ou senha inválidos.';
const TOO_MANY_REQUESTS_MESSAGE = 'Muitas tentativas. Aguarde um minuto.';

// Valid bcrypt hash (10 rounds) compared when the e-mail does not exist,
// so unknown and known e-mails take similar time and cannot be told apart by timing.
const DUMMY_HASH = '$2b$10$HKxKMe/iGaJnT3363ubt5uz4h9LebC9ohps9TOgOgJDm1t.Kbe8oO';

export async function authRoutes(app: FastifyInstance): Promise<void> {
  app.post(
    '/auth/signin',
    {
      config: {
        rateLimit: {
          max: 10,
          timeWindow: '1 minute',
          errorResponseBuilder: () => ({ statusCode: 429, message: TOO_MANY_REQUESTS_MESSAGE }),
        },
      },
    },
    async (request, reply) => {
      const parsed = signInSchema.safeParse(request.body);

      if (!parsed.success) {
        const response = badRequest({ error: 'Dados inválidos.', issues: parsed.error.issues });
        return reply.status(response.statusCode).send(response.body);
      }

      const { email, password } = parsed.data;

      const [admin] = await db.select().from(admins).where(eq(admins.email, email)).limit(1);

      const passwordMatches = await bcrypt.compare(password, admin?.passwordHash ?? DUMMY_HASH);

      if (!admin || !passwordMatches) {
        const response = unauthorized({ error: INVALID_CREDENTIALS_MESSAGE });
        return reply.status(response.statusCode).send(response.body);
      }

      const response = ok({
        accessToken: signAccessToken(admin.id),
        admin: serializeAdmin(admin),
      });
      return reply.status(response.statusCode).send(response.body);
    },
  );

  app.get('/auth/me', { preHandler: authenticate }, async (request, reply) => {
    const adminId = request.adminId;

    if (!adminId) {
      const response = unauthorized({ error: 'Não autenticado.' });
      return reply.status(response.statusCode).send(response.body);
    }

    const [admin] = await db.select().from(admins).where(eq(admins.id, adminId)).limit(1);

    if (!admin) {
      const response = unauthorized({ error: 'Não autenticado.' });
      return reply.status(response.statusCode).send(response.body);
    }

    const response = ok({ admin: serializeAdmin(admin) });
    return reply.status(response.statusCode).send(response.body);
  });
}
