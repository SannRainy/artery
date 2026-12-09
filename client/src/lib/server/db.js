import knex from 'knex';
import { attachPaginate } from 'knex-paginate';

const globalForKnex = globalThis;

function resolveConnectionConfig() {
  const connectionString =
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    process.env.POSTGRES_URL_NON_POOLING;

  if (connectionString) {
    const isLocal =
      connectionString.includes('localhost') || connectionString.includes('127.0.0.1');
    return isLocal
      ? connectionString
      : {
          connectionString,
          ssl: { rejectUnauthorized: false },
        };
  }

  const host = process.env.POSTGRES_POOLER_HOST || process.env.POSTGRES_HOST;
  const database = process.env.POSTGRES_DATABASE;
  const user = process.env.POSTGRES_USER;
  const password = process.env.POSTGRES_PASSWORD;

  if (host && database && user && password) {
    return {
      host,
      port: parseInt(process.env.POSTGRES_PORT || '6543', 10),
      database,
      user,
      password,
      ssl: { rejectUnauthorized: false },
    };
  }

  throw new Error(
    'Database connection environment variables are not set (expected DATABASE_URL or POSTGRES_URL).'
  );
}

function createDb() {
  const connection = resolveConnectionConfig();

  const instance = knex({
    client: 'pg',
    connection,
    acquireConnectionTimeout: 10000,
    pool: {
      min: 0,
      max: 2,
      idleTimeoutMillis: 10000,
      reapIntervalMillis: 1000,
    },
  });

  attachPaginate();
  return instance;
}

export function getDb() {
  if (!globalForKnex.__arteryKnex) {
    globalForKnex.__arteryKnex = createDb();
  }
  return globalForKnex.__arteryKnex;
}
