const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization'
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...CORS }
  });
}

const ANON_KEY = 'sb_publishable_8EdSv3j9kxRkIJP7XfSppg_gfBGSkKV';

function baseUrl(env) {
  const b = env.SUPABASE_URL || 'https://orhgklhfltsfdumrrhup.supabase.co';
  return b.endsWith('/') ? b.slice(0, -1) : b;
}

function headers(env) {
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  return { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' };
}

async function verifyToken(env, token) {
  const res = await fetch(baseUrl(env) + '/auth/v1/user', {
    headers: { apikey: env.SUPABASE_ANON_KEY || ANON_KEY, Authorization: 'Bearer ' + token }
  });
  if (!res.ok) return null;
  const user = await res.json().catch(() => null);
  return user && user.id ? user : null;
}

export const onRequestPost = async ({ request, env }) => {
  try {
    if (!env.SUPABASE_SERVICE_ROLE_KEY) {
      return json({ success: false, error: 'Server is not configured' }, 500);
    }

    const auth = request.headers.get('Authorization') || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
    if (!token) return json({ success: false, error: 'Unauthorized' }, 401);

    const user = await verifyToken(env, token);
    if (!user) return json({ success: false, error: 'Unauthorized' }, 401);

    const rpc = await fetch(baseUrl(env) + '/rest/v1/rpc/amb_collect_commission', {
      method: 'POST',
      headers: headers(env),
      body: JSON.stringify({ p_user: user.id })
    });
    const result = await rpc.json().catch(() => ({}));

    if (!rpc.ok) {
      const reason = (result && (result.message || result.hint)) || ('status ' + rpc.status);
      return json({ success: false, error: 'Database setup problem (' + reason + '). Run amb.sql in the Supabase SQL Editor.' }, 500);
    }

    if (!result || !result.ok) {
      return json({ success: false, error: 'Not an ambassador account' }, 403);
    }

    const profRes = await fetch(
      baseUrl(env) + '/rest/v1/user_profiles?id=eq.' + encodeURIComponent(user.id) + '&select=user_data',
      { headers: headers(env) }
    );
    const rows = await profRes.json().catch(() => []);
    const ud = rows[0] && rows[0].user_data ? rows[0].user_data : {};
    const code = String(ud.referral_code || '');

    const refRes = await fetch(
      baseUrl(env) + '/rest/v1/user_profiles?select=user_data&user_data->>referred_by=ilike.' + encodeURIComponent(code),
      { headers: headers(env) }
    );
    const refRows = await refRes.json().catch(() => []);
    const referrals = (Array.isArray(refRows) ? refRows : []).map((r) => {
      const d = r.user_data || {};
      return {
        full_name: d.full_name || 'Student',
        status: d.status || 'pending',
        paid: d.ambpay === 'yes',
        commission: Number(d.amb_commission) || 0,
        date_registered: d.date_registered || null
      };
    });

    return json({
      success: true,
      added: result.added || 0,
      ambBalance: Number(ud.ambBalance) || 0,
      total_withdrawn: Number(ud.total_withdrawn) || 0,
      referral_code: code,
      referral_link: ud.referral_link || '',
      profile: ud,
      total: referrals.length,
      active: referrals.filter((r) => r.status === 'active').length,
      pending: referrals.filter((r) => r.status !== 'active').length,
      referrals: referrals
    });
  } catch (err) {
    return json({ success: false, error: 'Server error' }, 500);
  }
};

export const onRequestOptions = async () => new Response(null, { status: 204, headers: CORS });
