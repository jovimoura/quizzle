import { count, gte, sql } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { db } from '../db/index.js';
import { leads } from '../db/schema.js';
import { authenticate } from '../utils/auth-hook.js';
import { ok } from '../utils/http.js';
import { RESULT_BANDS } from '../utils/scoring.js';

const SAO_PAULO_TZ = 'America/Sao_Paulo';
const DAYS_WINDOW = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

// `en-CA` formats dates as YYYY-MM-DD.
const dayKeyFormatter = new Intl.DateTimeFormat('en-CA', { timeZone: SAO_PAULO_TZ });

// Last 30 calendar days in America/Sao_Paulo, oldest first, as YYYY-MM-DD.
// Brazil has no DST since 2019, so a fixed 24h step keeps the local calendar day correct.
function lastDayKeys(now: Date): string[] {
  const keys: string[] = [];

  for (let offset = DAYS_WINDOW - 1; offset >= 0; offset -= 1) {
    keys.push(dayKeyFormatter.format(new Date(now.getTime() - offset * DAY_MS)));
  }

  return keys;
}

// Admin dashboard routes. Registered under the `/admin` prefix; `authenticate` is scoped to this plugin only.
export async function adminDashboardRoutes(app: FastifyInstance): Promise<void> {
  app.addHook('preHandler', authenticate);

  app.get('/dashboard', async (_request, reply) => {
    const now = new Date();

    // Start of the local day (SP) 29 days ago, converted back to timestamptz, so the window
    // covers exactly the same 30 calendar days generated in JS.
    const windowStart = sql`(date_trunc('day', now() AT TIME ZONE 'America/Sao_Paulo') - interval '29 days') AT TIME ZONE 'America/Sao_Paulo'`;
    const dayExpression = sql<string>`to_char(date_trunc('day', ${leads.createdAt} AT TIME ZONE 'America/Sao_Paulo'), 'YYYY-MM-DD')`;

    const [totalRows, bandRows, dayRows] = await Promise.all([
      db.select({ total: count() }).from(leads),
      db.select({ band: leads.band, count: count() }).from(leads).groupBy(leads.band),
      db
        .select({ day: dayExpression, count: count() })
        .from(leads)
        .where(gte(leads.createdAt, windowStart))
        .groupBy(sql`1`),
    ]);

    const bandCounts = new Map<string, number>(
      bandRows.map((row): [string, number] => [row.band, row.count]),
    );
    const dayCounts = new Map<string, number>(
      dayRows.map((row): [string, number] => [row.day, row.count]),
    );

    const response = ok({
      total: totalRows[0]?.total ?? 0,
      byBand: RESULT_BANDS.map((band) => ({
        band: band.key,
        bandLabel: band.label,
        count: bandCounts.get(band.key) ?? 0,
      })),
      byDay: lastDayKeys(now).map((date) => ({
        date,
        count: dayCounts.get(date) ?? 0,
      })),
    });
    return reply.status(response.statusCode).send(response.body);
  });
}
