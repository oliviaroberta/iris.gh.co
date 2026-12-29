// Customer reviews in Airtable (table "Reviews" by default, same base and token as Orders).
// New reviews are saved as Pending; only reviews someone has set to Approved are ever read back.
//
// Fields: Name (primary)  Status (Pending / Approved / Rejected)  Rating (1–5)  Review
//         Product  Product slug  Email (never shown)  Submitted at

const TIMEOUT_MS = 10_000;

function config() {
  const token = process.env.AIRTABLE_TOKEN?.trim();
  const baseId = process.env.AIRTABLE_BASE_ID?.trim();
  const table = process.env.AIRTABLE_REVIEWS_TABLE?.trim() || 'Reviews';
  return token && baseId ? { token, baseId, table } : null;
}

export const isReviewStoreConfigured = () => Boolean(config());

async function airtable(query = '', { method = 'GET', body } = {}) {
  const cfg = config();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`https://api.airtable.com/v0/${cfg.baseId}/${encodeURIComponent(cfg.table)}${query}`, {
      method,
      headers: { Authorization: `Bearer ${cfg.token}`, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    const json = await response.json().catch(() => null);
    if (!response.ok) throw new Error(`Airtable ${response.status}: ${json?.error?.message || json?.error?.type || 'request failed'}`);
    return json;
  } finally {
    clearTimeout(timeout);
  }
}

export async function saveReview(review) {
  return airtable('', {
    method: 'POST',
    body: {
      typecast: true,
      records: [{
        fields: {
          Name: review.name,
          Status: 'Pending',
          Rating: review.rating,
          Review: review.text,
          Product: review.productName,
          'Product slug': review.slug,
          ...(review.email ? { Email: review.email } : {}),
          'Submitted at': new Date().toISOString(),
        },
      }],
    },
  });
}

// slug is validated by the caller (letters, digits, dashes only), so it is safe inside the formula.
export async function listApprovedReviews(slug) {
  const params = new URLSearchParams({
    filterByFormula: `AND({Status}='Approved',{Product slug}='${slug}')`,
    maxRecords: '50',
    'sort[0][field]': 'Submitted at',
    'sort[0][direction]': 'desc',
  });
  for (const field of ['Name', 'Rating', 'Review', 'Submitted at']) params.append('fields[]', field);
  const json = await airtable(`?${params}`);
  return (json?.records || [])
    .map((record) => ({
      id: record.id,
      name: String(record.fields?.Name || 'IRIS customer').trim(),
      rating: Math.min(5, Math.max(1, Math.round(Number(record.fields?.Rating) || 5))),
      text: String(record.fields?.Review || '').trim(),
      date: record.fields?.['Submitted at'] || record.createdTime || null,
    }))
    .filter((review) => review.text);
}
