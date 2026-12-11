import jwt from 'jsonwebtoken';
import { describe, expect, it } from 'vitest';
import { buildApp } from '../utils/app.js';

// None of these tests reach the database: auth is checked before any query,
// and the signin body is rejected by validation before any lookup.
describe('admin authentication', () => {
  it('responde 401 em GET /auth/me sem header Authorization', async () => {
    const app = buildApp();

    const response = await app.inject({ method: 'GET', url: '/auth/me' });

    expect(response.statusCode).toBe(401);
    expect(response.json()).toEqual({ error: 'Não autenticado.' });
    await app.close();
  });

  it('responde 401 em GET /auth/me com token inválido', async () => {
    const app = buildApp();

    const response = await app.inject({
      method: 'GET',
      url: '/auth/me',
      headers: { authorization: 'Bearer invalido' },
    });

    expect(response.statusCode).toBe(401);
    expect(response.json()).toEqual({ error: 'Não autenticado.' });
    await app.close();
  });

  it('responde 401 em GET /auth/me com token assinado com outro segredo', async () => {
    const app = buildApp();
    const forgedToken = jwt.sign({}, 'another-secret-with-at-least-32-characters', {
      subject: '11111111-1111-4111-8111-111111111111',
      expiresIn: '8h',
    });

    const response = await app.inject({
      method: 'GET',
      url: '/auth/me',
      headers: { authorization: `Bearer ${forgedToken}` },
    });

    expect(response.statusCode).toBe(401);
    expect(response.json()).toEqual({ error: 'Não autenticado.' });
    await app.close();
  });

  it('responde 400 em POST /auth/signin com corpo vazio', async () => {
    const app = buildApp();

    const response = await app.inject({ method: 'POST', url: '/auth/signin', payload: {} });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({ error: expect.any(String) });
    await app.close();
  });
});
