const crypto = require('crypto');

function hashSessionToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken || '')).digest('hex');
}

function isSecureRequest(req) {
  if (process.env.COOKIE_SECURE === 'true') return true;
  if (process.env.COOKIE_SECURE === 'false') return false;
  if (req.secure) return true;
  const xfProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
  return xfProto === 'https';
}

function getClientIp(req) {
  const xf = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return xf || req.ip || req.socket?.remoteAddress || 'unknown';
}

function securityHeaders(req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('X-XSS-Protection', '0');
  res.setHeader(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com data:",
      "img-src 'self' data: blob:",
      "connect-src 'self'",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join('; ')
  );

  if (isSecureRequest(req)) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
}

function createRateLimiter({ windowMs, max, message }) {
  const hits = new Map();

  // Periodic cleanup to keep memory bounded
  const cleanup = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits.entries()) {
      if (now >= entry.resetAt) hits.delete(key);
    }
  }, Math.max(windowMs, 60_000));
  if (cleanup.unref) cleanup.unref();

  return function rateLimitMiddleware(req, res, next) {
    const ip = getClientIp(req);
    const now = Date.now();
    let entry = hits.get(ip);
    if (!entry || now >= entry.resetAt) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(ip, entry);
    }
    entry.count += 1;

    if (entry.count > max) {
      const retrySec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retrySec));
      return res.status(429).json({
        error: message || `Bạn thao tác quá nhanh. Vui lòng thử lại sau ${retrySec} giây.`,
      });
    }
    next();
  };
}

// CSRF protection for cookie-authenticated state-changing API calls
function csrfGuard(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();

  const xrw = req.headers['x-requested-with'];
  const origin = req.headers.origin;
  const host = req.headers['x-forwarded-host'] || req.get('host');

  // If browser sends Origin, verify it strictly matches Host
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost !== host) {
        return res.status(403).json({ error: 'Yêu cầu bị từ chối vì không hợp lệ nguồn gốc (CSRF).' });
      }
    } catch (_) {
      return res.status(403).json({ error: 'Origin không hợp lệ.' });
    }
  }

  // Require explicit AJAX header or JSON content-type (prevents simple cross-site HTML form POSTs)
  const contentType = String(req.headers['content-type'] || '').toLowerCase();
  const isAjax = xrw === 'XMLHttpRequest';
  const isJson = contentType.includes('application/json');
  const isMultipart = contentType.includes('multipart/form-data');

  if (!isAjax && !isJson && !(isMultipart && origin)) {
    return res.status(403).json({ error: 'Yêu cầu thiếu tiêu đề xác thực hợp lệ.' });
  }

  next();
}

// Neutralize Excel/CSV formula injection (DDE / = + @ -)
function safeCsvCell(val) {
  let s = val === null || val === undefined ? '' : String(val);
  if (/^[=+@\t\r]/.test(s) || /^-[^0-9.]/.test(s)) {
    s = `'${s}`;
  }
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

// Validate Microsoft Access (.MDB / Jet / ACE) magic header
function validateMdbBuffer(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 32) return false;
  const header = buf.subarray(4, 24).toString('ascii');
  return header.includes('Standard Jet DB') || header.includes('Standard ACE DB');
}

module.exports = {
  hashSessionToken,
  isSecureRequest,
  getClientIp,
  securityHeaders,
  createRateLimiter,
  csrfGuard,
  safeCsvCell,
  validateMdbBuffer,
};
