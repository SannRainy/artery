import knex from 'knex';
import { attachPaginate } from 'knex-paginate';

const globalForKnex = globalThis;

function createDb() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL environment variable is not set.');
  }

  const instance = knex({
    client: 'pg',
    connection: connectionString,
    pool: {
      min: 0,
      max: 2,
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
