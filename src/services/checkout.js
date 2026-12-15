async function request(url, options) {
  let response;
  try {
    response = await fetch(url, options);
  } catch {
    return { ok: false, network: true, error: 'We could not reach the payment service. Check your connection and try again.' };
  }
  const body = await response.json().catch(() => null);
  if (!body) return { ok: false, error: 'The payment service returned an unexpected response.' };
  return body;
}

export function startMobileMoneyCharge(payload) {
  return request('/api/checkout/charge', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function submitOtp(reference, otp) {
  return request('/api/checkout/otp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ reference, otp }),
  });
}

export function checkPaymentStatus(reference) {
  return request(`/api/checkout/status?reference=${encodeURIComponent(reference)}`, { headers: { Accept: 'application/json' } });
}
