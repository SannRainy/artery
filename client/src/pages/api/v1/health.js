import { getDb } from '../../../lib/server/db';
import { methodNotAllowed } from '../../../lib/server/auth';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return methodNotAllowed(res, ['GET']);
  }

  const envCheck = {
    DATABASE_CONNECTION: Boolean(
      process.env.DATABASE_URL ||
        process.env.POSTGRES_URL ||
        process.env.POSTGRES_PRISMA_URL ||
        process.env.POSTGRES_URL_NON_POOLING ||
        (process.env.POSTGRES_POOLER_HOST && process.env.POSTGRES_USER && process.env.POSTGRES_PASSWORD)
    ),
    JWT_SECRET: Boolean(process.env.JWT_SECRET || process.env.SUPABASE_JWT_SECRET),
    SUPABASE_URL: Boolean(process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL),
    SUPABASE_SERVICE_KEY: Boolean(
      process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
    ),
  };

  try {
    const db = getDb();
    await db.raw('SELECT 1 AS result');
    return res.status(200).json({
      status: 'OK',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'production',
      envCheck,
    });
  } catch (err) {
    console.error('Health check failed:', err);
    return res.status(500).json({
      status: 'ERROR',
      message: err.message,
      timestamp: new Date().toISOString(),
      envCheck,
    });
  }
}
