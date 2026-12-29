import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { Readable } from 'node:stream';
import test from 'node:test';
import charge from '../api/checkout/charge.js';
import otp from '../api/checkout/otp.js';
import status from '../api/checkout/status.js';
import webhook from '../api/paystack-webhook.js';
import { buildOrder } from '../api/_lib/order.js';
import { loadCatalog } from '../api/_lib/catalog.js';
import { normaliseGhanaPhone } from '../src/data/checkout.js';

const SECRET = 'sk_test_123';

const validOrder = () => ({
  customer: { fullName: 'Ama Mensah', email: 'ama@example.com', phone: '024 123 4567', deliveryArea: 'accra', address: 'House 12, Osu, near the clock tower' },
  payment: { phone: '+233551234987', provider: 'mtn' },
  items: [{ type: 'preorder', slug: 'ohemaa-wide-leg-jean', denim: 'dark-indigo', print: 'kente', size: 'M', quantity: 2, price: 1 }],
});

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
    const { status: code = 200, json } = await handler(String(url), init);
    return { ok: code < 400, status: code, json: async () => json };
  };
}

test.beforeEach(() => {
  process.env.PAYSTACK_SECRET_KEY = SECRET;
  delete process.env.AIRTABLE_TOKEN;
  delete process.env.AIRTABLE_BASE_ID;
  delete process.env.CHECKOUT_ALLOWED_ORIGINS;
});
test.afterEach(() => { globalThis.fetch = realFetch; });

test('normalises Ghana mobile numbers', () => {
  assert.equal(normaliseGhanaPhone('+233 55 123 4987'), '0551234987');
  assert.equal(normaliseGhanaPhone('233241234567'), '0241234567');
  assert.equal(normaliseGhanaPhone('0201234567'), '0201234567');
  assert.equal(normaliseGhanaPhone('12345'), null);
  assert.equal(normaliseGhanaPhone('0301234567'), null);
});

const catalog = await loadCatalog();

test('order uses catalog prices, not prices sent by the browser', () => {
  const { order } = buildOrder(validOrder(), catalog);
  assert.equal(order.items[0].unitPrice, 750);
  assert.equal(order.subtotal, 1500);
  assert.equal(order.total, 1500);
  assert.equal(order.payment.phone, '0551234987');
});

test('discount code is applied on the server', () => {
  const { order } = buildOrder({ ...validOrder(), discountCode: 'welcome10' }, catalog);
  assert.equal(order.discountCode, 'WELCOME10');
  assert.equal(order.discountAmount, 150);
  assert.equal(order.total, 1350);
  assert.equal(buildOrder({ ...validOrder(), discountCode: 'FREESTUFF' }, catalog).error, 'That discount code is not valid.');
});

test('rejects unknown products, bad sizes and missing details', () => {
  const pre = (extra) => ({ type: 'preorder', slug: 'ohemaa-wide-leg-jean', denim: 'black', print: 'kente', size: 'M', quantity: 1, ...extra });
  assert.equal(buildOrder({ ...validOrder(), items: [pre({ slug: 'nope' })] }, catalog).code, 'UNKNOWN_PRODUCT');
  assert.equal(buildOrder({ ...validOrder(), items: [pre({ size: 'XXXL' })] }, catalog).code, 'INVALID_SIZE');
  assert.equal(buildOrder({ ...validOrder(), items: [pre({ print: 'made-up' })] }, catalog).code, 'OPTION_UNAVAILABLE');
  assert.equal(buildOrder({ ...validOrder(), items: [pre({ type: 'ready', piece: 'x' })] }, catalog).code, 'UNKNOWN_PIECE');
  const missing = buildOrder({ ...validOrder(), customer: { fullName: 'A' } }, catalog);
  assert.deepEqual(missing.fields, ['fullName', 'email', 'phone', 'deliveryArea', 'address']);
  assert.ok(buildOrder({ ...validOrder(), payment: { phone: '0551234987', provider: 'xyz' } }, catalog).error);
  assert.ok(buildOrder({ ...validOrder(), items: [pre({ quantity: 11 })] }, catalog).error);
});

test('charge sends a GHS mobile money request in pesewas and reports the prompt', async () => {
  mockFetch(() => ({ json: { status: true, data: { status: 'pay_offline', display_text: 'Please complete authorization process on your mobile phone' } } }));
  const res = responseMock();
  await charge({ method: 'POST', headers: {}, body: { ...validOrder(), discountCode: 'WELCOME10' } }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.state, 'awaiting_approval');
  assert.match(res.body.reference, /^IRIS-/);
  const sent = calls[0];
  assert.equal(sent.url, 'https://api.paystack.co/charge');
  assert.equal(sent.init.headers.Authorization, `Bearer ${SECRET}`);
  assert.equal(sent.body.amount, 135000);
  assert.equal(sent.body.currency, 'GHS');
  assert.deepEqual(sent.body.mobile_money, { phone: '0551234987', provider: 'mtn' });
  assert.equal(sent.body.metadata.total_pesewas, 135000);
});

test('charge handles OTP requests, declines and missing keys', async () => {
  mockFetch(() => ({ json: { status: true, data: { status: 'send_otp', display_text: 'Enter the code sent to your phone' } } }));
  let res = responseMock();
  await charge({ method: 'POST', headers: {}, body: validOrder() }, res);
  assert.equal(res.body.state, 'needs_otp');

  mockFetch(() => ({ json: { status: true, data: { status: 'failed', gateway_response: 'Insufficient funds' } } }));
  res = responseMock();
  await charge({ method: 'POST', headers: {}, body: validOrder() }, res);
  assert.equal(res.body.state, 'failed');
  assert.match(res.body.message, /not enough money/);

  delete process.env.PAYSTACK_SECRET_KEY;
  res = responseMock();
  await charge({ method: 'POST', headers: {}, body: validOrder() }, res);
  assert.equal(res.statusCode, 503);
  assert.equal(res.body.code, 'PAYMENTS_NOT_CONFIGURED');
});

test('charge saves the order to Airtable before charging when configured', async () => {
  process.env.AIRTABLE_TOKEN = 'pat_test';
  process.env.AIRTABLE_BASE_ID = 'appTEST';
  mockFetch((url) => url.includes('airtable')
    ? { json: { records: [{ id: 'rec1' }] } }
    : { json: { status: true, data: { status: 'pay_offline' } } });
  const res = responseMock();
  await charge({ method: 'POST', headers: {}, body: validOrder() }, res);
  assert.equal(res.statusCode, 200);
  assert.match(calls[0].url, /api\.airtable\.com\/v0\/appTEST\/Orders/);
  assert.equal(calls[0].body.records[0].fields.Status, 'Awaiting payment');
  assert.equal(calls[0].body.records[0].fields.Total, 1500);
  assert.match(calls[1].url, /paystack/);
});

test('a payment Paystack refuses is marked Failed in Airtable', async () => {
  process.env.AIRTABLE_TOKEN = 'pat_test';
  process.env.AIRTABLE_BASE_ID = 'appTEST';
  mockFetch((url, init) => {
    if (url.includes('paystack')) return { status: 400, json: { status: false, message: 'Invalid phone number' } };
    if (url.includes('filterByFormula')) return { json: { records: [{ id: 'recOrder', fields: { Status: 'Awaiting payment' } }] } };
    return { json: { records: [{ id: 'recOrder' }] } };
  });
  const res = responseMock();
  await charge({ method: 'POST', headers: {}, body: validOrder() }, res);
  assert.equal(res.statusCode, 400);
  assert.equal(res.body.error, 'Invalid phone number');
  const patch = calls.find((call) => call.init.method === 'PATCH');
  assert.equal(patch.body.fields.Status, 'Failed');
  assert.match(patch.body.fields['Payment message'], /Invalid phone number/);
});

test('charge does not take money if the order cannot be saved', async () => {
  process.env.AIRTABLE_TOKEN = 'pat_test';
  process.env.AIRTABLE_BASE_ID = 'appTEST';
  mockFetch(() => ({ status: 500, json: { error: { type: 'SERVER_ERROR' } } }));
  const res = responseMock();
  await charge({ method: 'POST', headers: {}, body: validOrder() }, res);
  assert.equal(res.statusCode, 502);
  assert.equal(calls.length, 1);
});

test('status reports paid only when the amount matches', async () => {
  mockFetch(() => ({ json: { status: true, data: { status: 'success', amount: 75000, currency: 'GHS', metadata: { total_pesewas: 75000 } } } }));
  let res = responseMock();
  await status({ method: 'GET', query: { reference: 'IRIS-ABC123-XYZ' } }, res);
  assert.equal(res.body.state, 'paid');

  mockFetch(() => ({ json: { status: true, data: { status: 'success', amount: 100, currency: 'GHS', metadata: { total_pesewas: 75000 } } } }));
  res = responseMock();
  await status({ method: 'GET', query: { reference: 'IRIS-ABC123-XYZ' } }, res);
  assert.equal(res.body.state, 'review');

  mockFetch(() => ({ json: { status: true, data: { status: 'ongoing' } } }));
  res = responseMock();
  await status({ method: 'GET', query: { reference: 'IRIS-ABC123-XYZ' } }, res);
  assert.equal(res.body.state, 'pending');

  res = responseMock();
  await status({ method: 'GET', query: { reference: "x'; drop" } }, res);
  assert.equal(res.statusCode, 400);
});

test('otp forwards the code to Paystack', async () => {
  mockFetch(() => ({ json: { status: true, data: { status: 'pay_offline', display_text: 'Approve on your phone' } } }));
  const res = responseMock();
  await otp({ method: 'POST', headers: {}, body: { reference: 'IRIS-ABC123-XYZ', otp: '123 456' } }, res);
  assert.equal(res.body.state, 'awaiting_approval');
  assert.deepEqual(calls[0].body, { otp: '123456', reference: 'IRIS-ABC123-XYZ' });
});

function signedRequest(payload, secret = SECRET) {
  const raw = JSON.stringify(payload);
  const signature = crypto.createHmac('sha512', secret).update(raw).digest('hex');
  const req = Readable.from([Buffer.from(raw)]);
  req.method = 'POST';
  req.headers = { 'x-paystack-signature': signature };
  return req;
}

test('webhook rejects bad signatures and verifies good ones with Paystack', async () => {
  mockFetch(() => ({ json: { status: true, data: { status: 'success', amount: 75000, currency: 'GHS', metadata: { total_pesewas: 75000 } } } }));
  let res = responseMock();
  await webhook(signedRequest({ event: 'charge.success', data: { reference: 'IRIS-ABC123-XYZ' } }, 'sk_test_wrong'), res);
  assert.equal(res.statusCode, 401);
  assert.equal(calls.length, 0);

  res = responseMock();
  await webhook(signedRequest({ event: 'charge.success', data: { reference: 'IRIS-ABC123-XYZ' } }), res);
  assert.equal(res.statusCode, 200);
  assert.match(calls[0].url, /transaction\/verify\/IRIS-ABC123-XYZ/);
});
