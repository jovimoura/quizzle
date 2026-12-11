import { afterEach, describe, expect, it } from 'vitest';
import { buildApp } from '../utils/app.js';

// These tests do not touch the database: validation (400) and the rate limit (429)
// both run before the quiz is loaded.
describe('POST /leads', () => {
  const apps: Array<ReturnType<typeof buildApp>> = [];

  afterEach(async () => {
    await Promise.all(apps.splice(0).map((app) => app.close()));
  });

  it('responde 400 quando o corpo é inválido', async () => {
    const app = buildApp();
    apps.push(app);

    const response = await app.inject({ method: 'POST', url: '/leads', payload: {} });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({ error: expect.any(String) });
  });

  it('responde 429 a partir do 6º envio no mesmo minuto', async () => {
    const app = buildApp();
    apps.push(app);

    const statuses: number[] = [];
    let lastBody: unknown;
    for (let attempt = 0; attempt < 6; attempt += 1) {
      const response = await app.inject({ method: 'POST', url: '/leads', payload: {} });
      statuses.push(response.statusCode);
      lastBody = response.json();
    }

    expect(statuses.slice(0, 5)).toEqual([400, 400, 400, 400, 400]);
    expect(statuses[5]).toBe(429);
    expect(lastBody).toEqual({ error: 'Muitas tentativas. Aguarde um minuto.' });
  });
});
