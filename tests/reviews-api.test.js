import assert from 'node:assert/strict';
import test from 'node:test';
import reviews, { validateReview } from '../api/reviews.js';

function responseMock() {
  return {
    headers: {}, statusCode: 0, body: undefined,
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
}

const realFetch = globalThis.fetch;
let calls = [];
function mockFetch(handler) {
  calls = [];
  globalThis.fetch = async (url, init = {}) => {
    calls.push({ url: String(url), init, body: init.body ? JSON.parse(init.body) : undefined });
    const { status = 200, json } = await handler(String(url), init);
    return { ok: status < 400, status, json: async () => json };
  };
}

const goodReview = () => ({ product: 'ohemaa-wide-leg-jean', name: 'Akosua B.', rating: 5, review: 'The Kente hem is beautiful and the fit is perfect.', email: 'akosua@example.com' });

test.beforeEach(() => {
  process.env.AIRTABLE_TOKEN = 'pat_test';
  process.env.AIRTABLE_BASE_ID = 'appTEST';
  delete process.env.AIRTABLE_REVIEWS_TABLE;
  delete process.env.CHECKOUT_ALLOWED_ORIGINS;
  delete process.env.SANITY_PROJECT_ID;
  delete process.env.VITE_SANITY_PROJECT_ID;
});
test.afterEach(() => {
  globalThis.fetch = realFetch;
  delete process.env.AIRTABLE_TOKEN;
  delete process.env.AIRTABLE_BASE_ID;
});

test('review validation catches missing or bad fields', () => {
  assert.deepEqual(Object.keys(validateReview(goodReview()).errors), []);
  const { errors } = validateReview({ product: 'Bad Slug!', name: 'A', rating: 7, review: 'short', email: 'nope' });
  assert.deepEqual(Object.keys(errors).sort(), ['email', 'name', 'product', 'rating', 'review']);
});

test('a new review is saved to Airtable as Pending, never Approved', async () => {
  mockFetch(() => ({ json: { records: [{ id: 'rec1' }] } }));
  const res = responseMock();
  await reviews({ method: 'POST', headers: {}, body: { ...goodReview(), status: 'Approved' } }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(calls.length, 1);
  assert.match(calls[0].url, /api\.airtable\.com\/v0\/appTEST\/Reviews$/);
  const fields = calls[0].body.records[0].fields;
  assert.equal(fields.Status, 'Pending');
  assert.equal(fields.Rating, 5);
  assert.equal(fields['Product slug'], 'ohemaa-wide-leg-jean');
  assert.equal(fields.Product, 'Ohemaa Wide Leg Jean');
});

test('reviews for unknown products and spam-bot submissions are not saved', async () => {
  mockFetch(() => ({ json: {} }));
  const unknown = responseMock();
  await reviews({ method: 'POST', headers: {}, body: { ...goodReview(), product: 'not-a-product' } }, unknown);
  assert.equal(unknown.statusCode, 400);

  const bot = responseMock();
  await reviews({ method: 'POST', headers: {}, body: { ...goodReview(), website: 'http://spam.example' } }, bot);
  assert.equal(bot.statusCode, 200);
  assert.equal(calls.length, 0);
});

test('only approved reviews for the product are listed, without emails', async () => {
  mockFetch(() => ({ json: { records: [
    { id: 'rec1', createdTime: '2026-12-01T10:00:00.000Z', fields: { Name: 'Esi', Rating: 4, Review: 'Lovely jeans.', 'Submitted at': '2026-12-01T10:00:00.000Z' } },
  ] } }));
  const res = responseMock();
  await reviews({ method: 'GET', headers: {}, query: { product: 'ohemaa-wide-leg-jean' } }, res);
  assert.equal(res.statusCode, 200);
  const url = new URL(calls[0].url);
  assert.equal(url.searchParams.get('filterByFormula'), "AND({Status}='Approved',{Product slug}='ohemaa-wide-leg-jean')");
  assert.ok(!url.searchParams.getAll('fields[]').includes('Email'));
  assert.deepEqual(res.body.reviews, [{ id: 'rec1', name: 'Esi', rating: 4, text: 'Lovely jeans.', date: '2026-12-01T10:00:00.000Z' }]);
});

test('listing rejects slugs that could break the Airtable formula', async () => {
  mockFetch(() => ({ json: { records: [] } }));
  const res = responseMock();
  await reviews({ method: 'GET', headers: {}, query: { product: "x',TRUE())" } }, res);
  assert.equal(res.statusCode, 400);
  assert.equal(calls.length, 0);
});
