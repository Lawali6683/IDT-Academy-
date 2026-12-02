const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization'
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...CORS }
  });
}

async function getToken(env, base) {
  const basic = btoa(env.MONNIFY_API_KEY + ':' + env.MONNIFY_SECRET_KEY);
  const res = await fetch(base + '/api/v1/auth/login', {
    method: 'POST',
    headers: { Authorization: 'Basic ' + basic }
  });
  const data = await res.json().catch(() => ({}));
  return data && data.responseBody ? data.responseBody.accessToken : '';
}

export const onRequestGet = async ({ request, env }) => {
  try {
    const url = new URL(request.url);
    const accountNumber = String(url.searchParams.get('accountNumber') || '').trim();
    const bankCode = String(url.searchParams.get('bankCode') || '').trim();

    if (!/^\d{10}$/.test(accountNumber) || !/^\d{3,6}$/.test(bankCode)) {
      return json({ requestSuccessful: false, error: 'Invalid account number or bank code' }, 400);
    }

    if (!env.MONNIFY_API_KEY || !env.MONNIFY_SECRET_KEY) {
      return json({ requestSuccessful: false, error: 'Verification service is not configured' }, 500);
    }

    const base = env.MONNIFY_BASE_URL || 'https://api.monnify.com';
    const token = await getToken(env, base);
    if (!token) {
      return json({ requestSuccessful: false, error: 'Verification service unavailable' }, 502);
    }

    const res = await fetch(
      base + '/api/v1/disbursements/account/validate?accountNumber=' + encodeURIComponent(accountNumber) + '&bankCode=' + encodeURIComponent(bankCode),
      { headers: { Authorization: 'Bearer ' + token } }
    );
    const data = await res.json().catch(() => ({}));
    const name = data && data.responseBody ? data.responseBody.accountName : '';

    if (data && data.requestSuccessful && name) {
      return json({ requestSuccessful: true, responseBody: { accountName: name } });
    }
    return json({ requestSuccessful: false, error: 'Account could not be verified' }, 404);
  } catch (err) {
    return json({ requestSuccessful: false, error: 'Server error' }, 500);
  }
};

export const onRequestOptions = async () => new Response(null, { status: 204, headers: CORS });
