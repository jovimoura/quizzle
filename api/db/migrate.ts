import 'dotenv/config';
import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { migrate } from 'drizzle-orm/neon-http/migrator';

async function runMigrations(): Promise<void> {
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;

  if (!url) {
    throw new Error('DATABASE_URL_UNPOOLED ou DATABASE_URL precisa estar definida em api/.env.');
  }

  const db = drizzle(neon(url));

  await migrate(db, { migrationsFolder: 'drizzle' });
  console.log('Migrations aplicadas com sucesso.');
}

runMigrations()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    console.error('Falha ao aplicar migrations:', error);
    process.exit(1);
  });
