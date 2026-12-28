// Small helpers shared by the API functions. Files in api/_lib are not routes.

export const MAX_BODY_BYTES = 16 * 1024;

export function sendJson(res, status, body) {
  res.setHeader('Cache-Control', 'no-store');
  return res.status(status).json(body);
}

// preferStream: read the untouched request bytes first. The webhook signature is computed
// over the exact bytes Paystack sent, so re-serialising a parsed body could break it.
export async function readRawBody(req, { preferStream = false, maxBytes = MAX_BODY_BYTES } = {}) {
  if (preferStream && typeof req[Symbol.asyncIterator] === 'function' && req.readable !== false) {
    let raw = '';
    for await (const chunk of req) {
      raw += chunk;
      if (Buffer.byteLength(raw) > maxBytes) throw new Error('BODY_TOO_LARGE');
    }
    if (raw) return raw;
  }
  if (typeof req.body === 'string') return req.body;
  if (Buffer.isBuffer(req.body)) return req.body.toString('utf8');
  if (req.body && typeof req.body === 'object') return JSON.stringify(req.body);
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (Buffer.byteLength(raw) > maxBytes) throw new Error('BODY_TOO_LARGE');
  }
  return raw;
}

export async function readJsonBody(req, { maxBytes = MAX_BODY_BYTES } = {}) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  const raw = await readRawBody(req, { maxBytes });
  if (Buffer.byteLength(raw) > maxBytes) throw new Error('BODY_TOO_LARGE');
  return JSON.parse(raw || '{}');
}

export function methodNotAllowed(res, allowed) {
  res.setHeader('Allow', allowed);
  return sendJson(res, 405, { ok: false, error: 'Method not allowed.' });
}

export function isAllowedOrigin(req) {
  const configured = process.env.CHECKOUT_ALLOWED_ORIGINS?.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  const origin = req.headers?.origin;
  return !configured?.length || !origin || configured.includes(origin);
}

// Paystack references: letters, digits, dashes. Keeps junk out of URLs and Airtable formulas.
export const isValidReference = (value) => typeof value === 'string' && /^IRIS-[A-Z0-9-]{6,40}$/.test(value);
