// POST /api/custom-request
// "Bring your own Ankara" requests. Saved to the Airtable "Custom requests" table, with the fabric photo
// attached, so she can review it, quote on WhatsApp and send a Paystack payment link.

import { normaliseGhanaPhone } from '../src/data/checkout.js';
import { isAllowedOrigin, methodNotAllowed, readJsonBody, sendJson } from './_lib/http.js';
import { loadCatalog } from './_lib/catalog.js';

const MAX_PHOTO_BYTES = 3 * 1024 * 1024;
const TIMEOUT_MS = 15_000;
export const FABRIC_CHOICES = {
  dropoff: 'Customer will drop it at the studio',
  rider: 'Customer will send it by rider',
  source: 'Please source a similar print',
};

const clean = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

function airtableConfig() {
  const token = process.env.AIRTABLE_TOKEN?.trim();
  const baseId = process.env.AIRTABLE_BASE_ID?.trim();
  const table = process.env.AIRTABLE_REQUESTS_TABLE?.trim() || 'Custom requests';
  return token && baseId ? { token, baseId, table } : null;
}

async function airtableFetch(url, cfg, body) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${cfg.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const json = await response.json().catch(() => null);
    if (!response.ok) throw new Error(`Airtable ${response.status}: ${json?.error?.message || json?.error?.type || 'request failed'}`);
    return json;
  } finally {
    clearTimeout(timeout);
  }
}

export function validateRequest(input, catalog) {
  if (!input || typeof input !== 'object') return { error: 'A valid request is required.' };
  if (clean(input.website, 200)) return { error: 'Unable to send this request.' };

  const fields = [];
  const fullName = clean(input.fullName, 120);
  const phone = normaliseGhanaPhone(input.phone);
  const email = clean(input.email, 254).toLowerCase();
  const product = catalog.products.find((item) => item.slug === input.style);
  const fabricSource = FABRIC_CHOICES[input.fabricSource];
  if (fullName.length < 2) fields.push('fullName');
  if (!phone) fields.push('phone');
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fields.push('email');
  if (!product) fields.push('style');
  if (!fabricSource) fields.push('fabricSource');
  const size = clean(input.size, 10);
  if (product && size && !product.sizes.includes(size)) fields.push('size');

  let photo = null;
  if (input.photo) {
    const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(input.photo));
    if (!match) fields.push('photo');
    else {
      const bytes = Math.floor(match[2].length * 3 / 4);
      if (bytes > MAX_PHOTO_BYTES) return { error: 'That photo is too large. Please choose a smaller one.', fields: ['photo'] };
      photo = { contentType: match[1], base64: match[2], filename: `fabric.${match[1].split('/')[1].replace('jpeg', 'jpg')}` };
    }
  }
  if (fabricSource && input.fabricSource === 'source' && !photo && clean(input.notes, 1000).length < 5) {
    return { error: 'Please add a photo or describe the print you would like us to find.', fields: ['photo'] };
  }
  if (fields.length) return { error: 'Please check the highlighted details.', fields };

  return {
    request: {
      fullName, phone, email, size: size || 'Not sure',
      style: product.name,
      denim: clean(input.denim, 60) || 'Not sure',
      fabricSource,
      notes: clean(input.notes, 1000),
      photo,
    },
  };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res, 'POST');
  if (!isAllowedOrigin(req)) return sendJson(res, 403, { ok: false, error: 'Origin not allowed.' });

  let input;
  try {
    input = await readJsonBody(req, { maxBytes: 4.2 * 1024 * 1024 });
  } catch (error) {
    const tooLarge = error.message === 'BODY_TOO_LARGE';
    return sendJson(res, tooLarge ? 413 : 400, { ok: false, error: tooLarge ? 'That photo is too large. Please choose a smaller one.' : 'A valid request is required.' });
  }

  let catalog;
  try { catalog = await loadCatalog(); } catch { return sendJson(res, 503, { ok: false, error: 'Please try again in a minute.' }); }

  const result = validateRequest(input, catalog);
  if (result.error) return sendJson(res, 400, { ok: false, ...result });
  const { request } = result;

  const cfg = airtableConfig();
  if (!cfg) return sendJson(res, 503, { ok: false, code: 'NOT_CONFIGURED', error: 'Custom requests are not switched on yet. Please contact us directly.' });

  const id = `REQ-${Date.now().toString(36).toUpperCase()}`;
  let recordId;
  try {
    const created = await airtableFetch(`https://api.airtable.com/v0/${cfg.baseId}/${encodeURIComponent(cfg.table)}`, cfg, {
      typecast: true,
      records: [{ fields: {
        Request: id,
        Status: 'New',
        'Customer name': request.fullName,
        Phone: request.phone,
        Email: request.email,
        Style: request.style,
        'Denim colour': request.denim,
        Size: request.size,
        Fabric: request.fabricSource,
        Notes: request.notes,
        'Submitted at': new Date().toISOString(),
      } }],
    });
    recordId = created?.records?.[0]?.id;
  } catch (error) {
    console.error('Custom request not saved', error.message);
    return sendJson(res, 502, { ok: false, error: 'We could not send your request. Please try again.' });
  }

  let photoSaved = !request.photo;
  if (request.photo && recordId) {
    try {
      await airtableFetch(`https://content.airtable.com/v0/${cfg.baseId}/${recordId}/${encodeURIComponent('Fabric photo')}/uploadAttachment`, cfg, {
        contentType: request.photo.contentType,
        file: request.photo.base64,
        filename: request.photo.filename,
      });
      photoSaved = true;
    } catch (error) {
      console.error('Custom request photo not attached', id, error.message);
    }
  }

  return sendJson(res, 200, { ok: true, reference: id, photoSaved });
}
