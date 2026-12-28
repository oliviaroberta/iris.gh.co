import assert from 'node:assert/strict';
import test from 'node:test';
import { normaliseCatalog, resolveLine } from '../src/data/catalogModel.js';
import { buildOrder, readyItemsForMetadata } from '../api/_lib/order.js';
import { loadCatalog, resetCatalogCache } from '../api/_lib/catalog.js';
import { reduceStockForOrder } from '../api/_lib/stock.js';
import charge from '../api/checkout/charge.js';
import customRequest, { validateRequest } from '../api/custom-request.js';

// A catalog shaped like the Sanity query result.
const sanityResult = {
  collections: [{ slug: 'heritage', title: 'Heritage Denim Edition' }],
  denimColours: [
    { id: 'denim-light', name: 'Light Wash', hex: '#b9cadc', available: true },
    { id: 'denim-black', name: 'Black', hex: '#1d1d1f', available: true },
    { id: 'denim-old', name: 'Old Wash', hex: '#999999', available: false },
  ],
  ankaraPrints: [
    { id: 'print-kente', name: 'Gold Kente', image: 'https://cdn.sanity.io/images/p/production/kente.jpg', available: true },
    { id: 'print-gone', name: 'Sold Out Print', image: 'https://cdn.sanity.io/images/p/production/x.jpg', available: false },
  ],
  products: [
    {
      id: 'prod-ohemaa', slug: 'ohemaa', name: 'Ohemaa', price: 750, sizes: ['S', 'M', 'L'], sellingMode: 'both',
      photos: [{ image: 'https://cdn.sanity.io/images/p/production/ohemaa.jpg', alt: 'Ohemaa' }],
      denimOptions: ['denim-light', 'denim-black', 'denim-old'], printOptions: ['print-kente', 'print-gone'],
      readyPieces: [
        { key: 'piece1', denim: 'denim-light', print: 'print-kente', price: 800, photos: [], stock: [{ key: 'stockM', size: 'M', quantity: 2 }, { key: 'stockL', size: 'L', quantity: 0 }] },
        { key: 'piece2', denim: 'denim-black', print: 'print-kente', stock: [{ key: 'stockS', size: 'S', quantity: 0 }] },
      ],
    },
    {
      id: 'prod-ready', slug: 'agyeiwaa', name: 'Agyeiwaa', price: 700, sizes: ['M'], sellingMode: 'ready',
      photos: [{ image: 'https://cdn.sanity.io/images/p/production/a.jpg' }],
      denimOptions: ['denim-light'], printOptions: ['print-kente'], readyPieces: [],
    },
  ],
};

const catalog = normaliseCatalog(sanityResult, (key) => key);
const customer = { fullName: 'Ama Mensah', email: 'ama@example.com', phone: '0241234567', deliveryArea: 'accra', address: 'House 12, Osu' };
const payment = { phone: '0551234987', provider: 'mtn' };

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
const res = () => ({ statusCode: 0, headers: {}, setHeader(k, v) { this.headers[k] = v; }, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } });

test.afterEach(() => {
  globalThis.fetch = realFetch;
  for (const key of ['SANITY_PROJECT_ID', 'SANITY_WRITE_TOKEN', 'AIRTABLE_TOKEN', 'AIRTABLE_BASE_ID', 'PAYSTACK_SECRET_KEY']) delete process.env[key];
  resetCatalogCache();
});

test('catalog hides unavailable options and sold-out pieces', () => {
  const product = catalog.products.find((item) => item.slug === 'ohemaa');
  assert.deepEqual(product.denimOptions.map((item) => item.name), ['Light Wash', 'Black']);
  assert.deepEqual(product.printOptions.map((item) => item.name), ['Gold Kente']);
  assert.equal(product.canPreorder, true);
  assert.equal(product.hasReadyStock, true);
  assert.equal(product.readyPieces.find((piece) => piece.key === 'piece2').inStock, false);
  assert.match(product.images[0], /cdn\.sanity\.io.*\?w=1400&auto=format/);
  const readyOnly = catalog.products.find((item) => item.slug === 'agyeiwaa');
  assert.equal(readyOnly.canPreorder, false);
  assert.equal(readyOnly.inStock, false);
});

test('pre-order lines use the style price; ready pieces can have their own price', () => {
  const pre = resolveLine(catalog, { type: 'preorder', slug: 'ohemaa', denim: 'denim-black', print: 'print-kente', size: 'S', quantity: 1 });
  assert.equal(pre.ok, true);
  assert.equal(pre.unitPrice, 750);
  assert.equal(pre.label, 'Black · Gold Kente');
  const ready = resolveLine(catalog, { type: 'ready', slug: 'ohemaa', piece: 'piece1', size: 'M', quantity: 1 });
  assert.equal(ready.unitPrice, 800);
  assert.equal(ready.available, 2);
  assert.equal(resolveLine(catalog, { type: 'preorder', slug: 'ohemaa', denim: 'denim-old', print: 'print-kente', size: 'S', quantity: 1 }).code, 'OPTION_UNAVAILABLE');
  assert.equal(resolveLine(catalog, { type: 'ready', slug: 'ohemaa', piece: 'piece1', size: 'L', quantity: 1 }).code, 'SOLD_OUT');
  assert.equal(resolveLine(catalog, { type: 'preorder', slug: 'agyeiwaa', denim: 'denim-light', print: 'print-kente', size: 'M', quantity: 1 }).code, 'PREORDER_CLOSED');
});

test('cannot buy more ready pieces than are in stock, even across repeated lines', () => {
  const line = { type: 'ready', slug: 'ohemaa', piece: 'piece1', size: 'M', quantity: 2 };
  assert.ok(buildOrder({ customer, payment, items: [line] }, catalog).order);
  const tooMany = buildOrder({ customer, payment, items: [line, { ...line, quantity: 1 }] }, catalog);
  assert.match(tooMany.error, /left in size M|sold out/i);
});

test('mixed orders are labelled and carry the ready items for stock reduction', () => {
  const { order } = buildOrder({ customer, payment, items: [
    { type: 'ready', slug: 'ohemaa', piece: 'piece1', size: 'M', quantity: 1 },
    { type: 'preorder', slug: 'ohemaa', denim: 'denim-light', print: 'print-kente', size: 'L', quantity: 1 },
  ] }, catalog);
  assert.equal(order.orderType, 'Mixed');
  assert.equal(order.total, 1550);
  assert.deepEqual(readyItemsForMetadata(order.items), [['prod-ohemaa', 'piece1', 'stockM', 1]]);
  assert.match(order.items[1].description, /Pre-order/);
});

test('server loads the catalog fresh from Sanity when configured', async () => {
  process.env.SANITY_PROJECT_ID = 'abc123';
  mockFetch(() => ({ json: { result: sanityResult } }));
  const loaded = await loadCatalog({ fresh: true });
  assert.match(calls[0].url, /^https:\/\/abc123\.api\.sanity\.io\/v2025-02-19\/data\/query\/production\?query=/);
  assert.match(calls[0].url, /perspective=published/);
  assert.equal(loaded.products.length, 2);
});

test('checkout refuses to charge when Sanity cannot be reached', async () => {
  process.env.SANITY_PROJECT_ID = 'abc123';
  process.env.PAYSTACK_SECRET_KEY = 'sk_test_x';
  mockFetch(() => ({ status: 500, json: {} }));
  const response = res();
  await charge({ method: 'POST', headers: {}, body: { customer, payment, items: [{ type: 'preorder', slug: 'ohemaa', denim: 'denim-light', print: 'print-kente', size: 'M', quantity: 1 }] } }, response);
  assert.equal(response.statusCode, 503);
  assert.equal(calls.some((call) => call.url.includes('paystack')), false);
});

test('stock is reduced once per order in a single transaction', async () => {
  process.env.SANITY_PROJECT_ID = 'abc123';
  process.env.SANITY_WRITE_TOKEN = 'sk_write';
  mockFetch(() => ({ json: { transactionId: 't1' } }));
  const result = await reduceStockForOrder('IRIS-ABC-123', [['prod-ohemaa', 'piece1', 'stockM', 2]]);
  assert.deepEqual(result, { reduced: 1 });
  const { mutations } = calls[0].body;
  assert.equal(calls[0].init.headers.Authorization, 'Bearer sk_write');
  assert.deepEqual(mutations[0].create._id, 'stockclaim.IRIS-ABC-123');
  assert.deepEqual(mutations[1], { patch: { id: 'prod-ohemaa', dec: { 'readyPieces[_key=="piece1"].stock[_key=="stockM"].quantity': 2 } } });

  mockFetch(() => ({ status: 409, json: { error: { description: 'Document already exists' } } }));
  assert.deepEqual(await reduceStockForOrder('IRIS-ABC-123', [['prod-ohemaa', 'piece1', 'stockM', 2]]), { alreadyDone: true });
});

test('stock reduction ignores malformed entries', async () => {
  process.env.SANITY_PROJECT_ID = 'abc123';
  process.env.SANITY_WRITE_TOKEN = 'sk_write';
  mockFetch(() => ({ json: {} }));
  assert.deepEqual(await reduceStockForOrder('IRIS-X', [['prod"]', 'p', 's', 1], ['a', 'b', 'c', 0]]), { skipped: 'nothing to reduce' });
  assert.equal(calls.length, 0);
});

test('custom requests are validated', () => {
  const ok = validateRequest({ fullName: 'Efua', phone: '0201234567', style: 'ohemaa', fabricSource: 'dropoff', size: 'M' }, catalog);
  assert.equal(ok.request.style, 'Ohemaa');
  assert.equal(ok.request.fabricSource, 'Customer will drop it at the studio');
  assert.deepEqual(validateRequest({ fullName: 'E', phone: '12', style: 'x', fabricSource: 'teleport' }, catalog).fields, ['fullName', 'phone', 'style', 'fabricSource']);
  assert.match(validateRequest({ fullName: 'Efua', phone: '0201234567', style: 'ohemaa', fabricSource: 'source' }, catalog).error, /photo or describe/);
  assert.deepEqual(validateRequest({ fullName: 'Efua', phone: '0201234567', style: 'ohemaa', fabricSource: 'dropoff', photo: 'data:text/html;base64,AAAA' }, catalog).fields, ['photo']);
});

test('custom request is saved to Airtable with the photo attached', async () => {
  process.env.AIRTABLE_TOKEN = 'pat_x';
  process.env.AIRTABLE_BASE_ID = 'appTEST';
  mockFetch((url) => url.includes('content.airtable.com') ? { json: { id: 'rec1' } } : { json: { records: [{ id: 'rec1' }] } });
  const response = res();
  await customRequest({ method: 'POST', headers: {}, body: { fullName: 'Efua Asante', phone: '0201234567', style: 'ohemaa-wide-leg-jean', fabricSource: 'rider', photo: 'data:image/jpeg;base64,/9j/4AAQ', notes: 'Hem only' } }, response);
  assert.equal(response.statusCode, 200);
  assert.match(response.body.reference, /^REQ-/);
  assert.equal(response.body.photoSaved, true);
  assert.match(calls[0].url, /api\.airtable\.com\/v0\/appTEST\/Custom%20requests/);
  assert.equal(calls[0].body.records[0].fields.Fabric, 'Customer will send it by rider');
  assert.equal(calls[0].body.records[0].fields.Status, 'New');
  assert.equal(calls[1].url, 'https://content.airtable.com/v0/appTEST/rec1/Fabric%20photo/uploadAttachment');
  assert.deepEqual(calls[1].body, { contentType: 'image/jpeg', file: '/9j/4AAQ', filename: 'fabric.jpg' });
});
