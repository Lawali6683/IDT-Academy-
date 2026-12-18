const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization'
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...CORS }
  });
}

export const onRequestPost = async ({ request, env }) => {
  try {
    if (!env.SUPABASE_SERVICE_ROLE_KEY) return json({ success: false, error: 'Server is not configured' }, 500);

    const auth = request.headers.get('Authorization') || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
    if (!token) return json({ success: false, error: 'Unauthorized' }, 401);

    const body = await request.json().catch(() => ({}));
    const id = String(body.id || '').trim();
    if (!UUID.test(id)) return json({ success: false, error: 'Invalid ambassador id' }, 400);

    const anon = env.SUPABASE_ANON_KEY || String(body.apikey || '').trim();
    if (!anon) return json({ success: false, error: 'Missing API key' }, 500);

    const base = (env.SUPABASE_URL || 'https://orhgklhfltsfdumrrhup.supabase.co').replace(/\/$/, '');
    const service = {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY,
      'Content-Type': 'application/json'
    };

    const del = await fetch(base + '/rest/v1/user_profiles?id=eq.' + id + '&user_data->>account_type=eq.ambassador', {
      method: 'DELETE',
      headers: { apikey: anon, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json', Prefer: 'return=representation' }
    });
    const rows = await del.json().catch(() => null);
    if (!del.ok || !Array.isArray(rows) || !rows.length) {
      return json({ success: false, error: 'You do not have permission to delete this ambassador, or it no longer exists.' }, 403);
    }

    await fetch(base + '/rest/v1/pending?pending_pay->>user_id=eq.' + id, { method: 'DELETE', headers: service }).catch(() => null);

    const au = await fetch(base + '/auth/v1/admin/users/' + id, { method: 'DELETE', headers: service });
    if (!au.ok && au.status !== 404) {
      return json({ success: false, error: 'The profile was deleted but the login account could not be removed. Delete this user in Supabase > Authentication > Users so the email can be used again.' }, 502);
    }

    return json({ success: true });
  } catch (err) {
    return json({ success: false, error: 'Server error' }, 500);
  }
};

export const onRequestOptions = async () => new Response(null, { status: 204, headers: CORS });
