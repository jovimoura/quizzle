import { asc, count, desc, eq } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { db } from '../db/index.js';
import { buildLeadFilters } from '../db/queries.js';
import { leadAnswers, leads } from '../db/schema.js';
import { exportLeadsQuerySchema, leadIdParamsSchema, listLeadsQuerySchema } from '../schemas/admin.js';
import { authenticate } from '../utils/auth-hook.js';
import { toCsv } from '../utils/csv.js';
import { badRequest, notFound, ok } from '../utils/http.js';
import { formatPhone } from '../utils/phone.js';
import { serializeAdminLeadDetail, serializeAdminLeadItem } from '../utils/serializers.js';

const INVALID_LEAD_ID_MESSAGE = 'Identificador inválido.';
const LEAD_NOT_FOUND_MESSAGE = 'Lead não encontrado.';
const EXPORT_MAX_ROWS = 10000;
const SAO_PAULO_TZ = 'America/Sao_Paulo';

const exportDateTimeFormatter = new Intl.DateTimeFormat('pt-BR', {
  timeZone: SAO_PAULO_TZ,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

// Formats a date as `dd/MM/yyyy HH:mm` in America/Sao_Paulo.
function formatExportDateTime(date: Date): string {
  const parts = exportDateTimeFormatter.formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes): string =>
    parts.find((candidate) => candidate.type === type)?.value ?? '';

  return `${part('day')}/${part('month')}/${part('year')} ${part('hour')}:${part('minute')}`;
}

// Admin lead routes. Registered under the `/admin` prefix; `authenticate` is scoped to this plugin only.
export async function adminLeadsRoutes(app: FastifyInstance): Promise<void> {
  app.addHook('preHandler', authenticate);

  app.get('/leads', async (request, reply) => {
    const parsed = listLeadsQuerySchema.safeParse(request.query);

    if (!parsed.success) {
      const response = badRequest({ error: 'Dados inválidos.', issues: parsed.error.issues });
      return reply.status(response.statusCode).send(response.body);
    }

    const { page, pageSize, search, band } = parsed.data;
    const filters = buildLeadFilters({ search, band });

    const [rows, totalRows] = await Promise.all([
      db
        .select()
        .from(leads)
        .where(filters)
        .orderBy(desc(leads.createdAt), desc(leads.id))
        .limit(pageSize)
        .offset((page - 1) * pageSize),
      db.select({ total: count() }).from(leads).where(filters),
    ]);

    const total = totalRows[0]?.total ?? 0;
    const response = ok({
      leads: rows.map((lead) => serializeAdminLeadItem(lead)),
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
      },
    });
    return reply.status(response.statusCode).send(response.body);
  });

  // Declared before `/leads/:id` for clarity; `export.csv` is a static segment.
  app.get('/leads/export.csv', async (request, reply) => {
    const parsed = exportLeadsQuerySchema.safeParse(request.query);

    if (!parsed.success) {
      const response = badRequest({ error: 'Dados inválidos.', issues: parsed.error.issues });
      return reply.status(response.statusCode).send(response.body);
    }

    const { search, band } = parsed.data;
    const rows = await db
      .select()
      .from(leads)
      .where(buildLeadFilters({ search, band }))
      .orderBy(desc(leads.createdAt), desc(leads.id))
      .limit(EXPORT_MAX_ROWS);

    const csv = toCsv(rows.map((lead) => serializeAdminLeadItem(lead)), [
      { header: 'nome', value: (lead) => lead.name },
      { header: 'email', value: (lead) => lead.email },
      { header: 'telefone', value: (lead) => formatPhone(lead.phone) },
      { header: 'pontuacao', value: (lead) => lead.score },
      { header: 'faixa', value: (lead) => lead.bandLabel },
      { header: 'criado_em', value: (lead) => formatExportDateTime(new Date(lead.createdAt)) },
    ]);

    return reply
      .header('Content-Type', 'text/csv; charset=utf-8')
      .header('Content-Disposition', 'attachment; filename="leads.csv"')
      .send(csv);
  });

  app.get('/leads/:id', async (request, reply) => {
    const parsed = leadIdParamsSchema.safeParse(request.params);

    if (!parsed.success) {
      const response = badRequest({ error: INVALID_LEAD_ID_MESSAGE });
      return reply.status(response.statusCode).send(response.body);
    }

    const [lead] = await db.select().from(leads).where(eq(leads.id, parsed.data.id)).limit(1);

    if (!lead) {
      const response = notFound({ error: LEAD_NOT_FOUND_MESSAGE });
      return reply.status(response.statusCode).send(response.body);
    }

    const answers = await db
      .select({
        questionPosition: leadAnswers.questionPosition,
        questionText: leadAnswers.questionText,
        optionText: leadAnswers.optionText,
        weight: leadAnswers.weight,
      })
      .from(leadAnswers)
      .where(eq(leadAnswers.leadId, lead.id))
      .orderBy(asc(leadAnswers.questionPosition));

    const response = ok({ lead: serializeAdminLeadDetail(lead, answers) });
    return reply.status(response.statusCode).send(response.body);
  });
}
