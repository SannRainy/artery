export function sendError(res, statusCode, message, extra = {}) {
  const timestamp = new Date().toISOString();
  const errorBody = {
    message,
    timestamp,
  };

  if (extra.code) {
    errorBody.code = extra.code;
  }
  if (extra.details && process.env.NODE_ENV !== 'production') {
    errorBody.details = extra.details;
  }

  return res.status(statusCode).json({
    success: false,
    error: errorBody,
  });
}

export function withApiHandler(allowedMethods, handler) {
  return async function apiHandler(req, res) {
    if (allowedMethods && !allowedMethods.includes(req.method)) {
      res.setHeader('Allow', allowedMethods);
      return sendError(res, 405, 'Method Not Allowed', { code: 'METHOD_NOT_ALLOWED' });
    }

    try {
      return await handler(req, res);
    } catch (err) {
      console.error(`[API Error] ${req.method} ${req.url}:`, err);
      const statusCode = err.statusCode || err.httpCode || 500;
      const message = statusCode >= 500 ? 'Internal server error' : err.message;
      return sendError(res, statusCode, message, {
        code: err.code || 'INTERNAL_ERROR',
        details: err.message,
      });
    }
  };
}
