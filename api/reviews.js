// GET  /api/reviews?product=<slug>  → approved reviews for that product
// POST /api/reviews                  → { product, name, rating, review, email?, website? } saved as Pending
import { isAllowedOrigin, methodNotAllowed, readJsonBody, sendJson } from './_lib/http.js';
import { loadCatalog } from './_lib/catalog.js';
import { isReviewStoreConfigured, listApprovedReviews, saveReview } from './_lib/reviews-store.js';

const SLUG = /^[a-z0-9-]{1,80}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const clean = (value, max) => String(value ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max);

export function validateReview(input = {}) {
  const errors = {};
  const slug = clean(input.product, 80);
  const name = clean(input.name, 60).replace(/\s+/g, ' ');
  const text = clean(input.review, 1500);
  const email = clean(input.email, 120);
  const rating = Number(input.rating);

  if (!SLUG.test(slug)) errors.product = 'Unknown product.';
  if (name.length < 2) errors.name = 'Please enter your name.';
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) errors.rating = 'Please choose a rating from 1 to 5 stars.';
  if (text.length < 10) errors.review = 'Please write at least a sentence about your jeans.';
  if (email && !EMAIL.test(email)) errors.email = 'That email doesn’t look right.';

  return { errors, review: { slug, name, text, email, rating } };
}

async function handleGet(req, res) {
  const slug = String(req.query?.product || '');
  if (!SLUG.test(slug)) return sendJson(res, 400, { ok: false, error: 'Unknown product.' });
  if (!isReviewStoreConfigured()) return sendJson(res, 200, { ok: true, reviews: [] });
  try {
    const reviews = await listApprovedReviews(slug);
    res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
    return res.status(200).json({ ok: true, reviews });
  } catch (error) {
    console.error('reviews list failed', error.message);
    return sendJson(res, 502, { ok: false, error: 'Reviews are unavailable right now.' });
  }
}

async function handlePost(req, res) {
  if (!isAllowedOrigin(req)) return sendJson(res, 403, { ok: false, error: 'Not allowed.' });
  let input;
  try { input = await readJsonBody(req); } catch { return sendJson(res, 400, { ok: false, error: 'Invalid request.' }); }

  // Hidden "website" field: people never see it, spam bots fill it in. Pretend it worked.
  if (clean(input?.website, 200)) return sendJson(res, 200, { ok: true });

  const { errors, review } = validateReview(input);
  if (Object.keys(errors).length) return sendJson(res, 400, { ok: false, error: Object.values(errors)[0], errors });

  let product;
  try {
    const catalog = await loadCatalog();
    product = catalog.products.find((item) => item.slug === review.slug);
  } catch (error) {
    console.error('reviews catalog failed', error.message);
  }
  if (!product) return sendJson(res, 400, { ok: false, error: 'Unknown product.' });

  if (!isReviewStoreConfigured()) return sendJson(res, 503, { ok: false, error: 'Reviews can’t be sent right now. Please try again later.' });
  try {
    await saveReview({ ...review, productName: product.name });
    return sendJson(res, 200, { ok: true });
  } catch (error) {
    console.error('review save failed', error.message);
    return sendJson(res, 502, { ok: false, error: 'Your review couldn’t be sent. Please try again.' });
  }
}

export default async function handler(req, res) {
  if (req.method === 'GET') return handleGet(req, res);
  if (req.method === 'POST') return handlePost(req, res);
  return methodNotAllowed(res, 'GET, POST');
}
