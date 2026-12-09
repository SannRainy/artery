import jwt from 'jsonwebtoken';
import cookie from 'cookie';

function extractToken(req) {
  const authHeader = req.headers['authorization'];
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.split(' ')[1];
  }
  if (req.headers.cookie) {
    const parsed = cookie.parse(req.headers.cookie);
    if (parsed.token) return parsed.token;
  }
  return null;
}

export function getJwtSecret() {
  return process.env.JWT_SECRET || process.env.SUPABASE_JWT_SECRET;
}

export function getOptionalUser(req) {
  const token = extractToken(req);
  if (!token) return null;

  const secretKey = getJwtSecret();
  if (!secretKey) {
    console.warn('Missing JWT_SECRET / SUPABASE_JWT_SECRET in environment; treating request as guest.');
    return null;
  }

  try {
    return jwt.verify(token, secretKey);
  } catch {
    return null;
  }
}

export function requireAuth(req, res) {
  const token = extractToken(req);
  const timestamp = new Date().toISOString();

  if (!token) {
    res.status(403).json({
      error: {
        message: 'No token provided',
        timestamp,
      },
    });
    return null;
  }

  const secretKey = getJwtSecret();
  if (!secretKey) {
    res.status(500).json({
      error: {
        message: 'Server misconfiguration',
        timestamp,
      },
    });
    return null;
  }

  try {
    return jwt.verify(token, secretKey);
  } catch {
    res.status(401).json({
      error: {
        message: 'Invalid or expired token',
        timestamp,
      },
    });
    return null;
  }
}

export function methodNotAllowed(res, allowedMethods) {
  res.setHeader('Allow', allowedMethods);
  return res.status(405).json({ error: { message: 'Method Not Allowed' } });
}
