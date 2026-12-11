import { describe, expect, it } from 'vitest';
import { buildApp } from '../utils/app.js';

// None of these tests reach the database: the authenticate preHandler rejects
// requests without a valid Bearer token before any query runs.
describe('admin leads authentication', () => {
  it('responde 401 em GET /admin/leads sem token', async () => {
    const app = buildApp();

    const response = await app.inject({ method: 'GET', url: '/admin/leads' });

    expect(response.statusCode).toBe(401);
    expect(response.json()).toEqual({ error: 'Não autenticado.' });
    await app.close();
  });

  it('responde 401 em GET /admin/leads/:id sem token', async () => {
    const app = buildApp();

    const response = await app.inject({
      method: 'GET',
      url: '/admin/leads/11111111-1111-4111-8111-111111111111',
    });

    expect(response.statusCode).toBe(401);
    expect(response.json()).toEqual({ error: 'Não autenticado.' });
    await app.close();
  });

  it('responde 401 em GET /admin/leads/export.csv sem token', async () => {
    const app = buildApp();

    const response = await app.inject({ method: 'GET', url: '/admin/leads/export.csv' });

    expect(response.statusCode).toBe(401);
    expect(response.json()).toEqual({ error: 'Não autenticado.' });
    await app.close();
  });

  it('responde 401 em GET /admin/dashboard sem token', async () => {
    const app = buildApp();

    const response = await app.inject({ method: 'GET', url: '/admin/dashboard' });

    expect(response.statusCode).toBe(401);
    expect(response.json()).toEqual({ error: 'Não autenticado.' });
    await app.close();
  });
});
