import { defineConfig } from 'vitest/config';

// Valores falsos e válidos para que os testes não dependam de api/.env.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: 'postgres://user:pass@localhost:5432/test',
      JWT_SECRET: 'test-secret-with-at-least-32-characters',
      CORS_ORIGIN: 'http://localhost:5173',
      ADMIN_NAME: 'Admin',
      ADMIN_EMAIL: 'admin@quizzle.dev',
      ADMIN_PASSWORD: 'admin12345',
    },
  },
});
