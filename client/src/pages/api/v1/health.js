import { getDb } from '../../../lib/server/db';
import { methodNotAllowed } from '../../../lib/server/auth';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return methodNotAllowed(res, ['GET']);
  }

  const envCheck = {
    DATABASE_URL: Boolean(process.env.DATABASE_URL),
    JWT_SECRET: Boolean(process.env.JWT_SECRET),
    SUPABASE_URL: Boolean(process.env.SUPABASE_URL),
    SUPABASE_SERVICE_KEY: Boolean(process.env.SUPABASE_SERVICE_KEY),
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
