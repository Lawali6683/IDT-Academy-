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

function root(env) {
  const b = env.SUPABASE_URL || 'https://orhgklhfltsfdumrrhup.supabase.co';
  return b.endsWith('/') ? b.slice(0, -1) : b;
}

function hdr(env) {
  const k = env.SUPABASE_SERVICE_ROLE_KEY;
  return { apikey: k, Authorization: 'Bearer ' + k, 'Content-Type': 'application/json' };
}

async function rest(env, path, options) {
  const res = await fetch(root(env) + '/rest/v1/' + path, Object.assign({ headers: hdr(env) }, options || {}));
  const data = await res.json().catch(() => null);
  return { ok: res.ok, data };
}

async function adminUser(env, request) {
  const auth = request.headers.get('Authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!token) return null;
  const res = await fetch(root(env) + '/auth/v1/user', {
    headers: { apikey: env.SUPABASE_ANON_KEY || ANON_KEY, Authorization: 'Bearer ' + token }
  });
  if (!res.ok) return null;
  const user = await res.json().catch(() => null);
  if (!user || !user.email) return null;
  const allowed = String(env.ADMIN_EMAILS || '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);
  return allowed.includes(String(user.email).toLowerCase()) ? user : null;
}

async function listAmbassadors(env) {
  const [amb, refs] = await Promise.all([
    rest(env, 'user_profiles?select=id,user_data&user_data->>account_type=eq.ambassador&limit=5000'),
    rest(env, 'user_profiles?select=user_data&user_data->>referred_by=ilike.amb*&limit=20000')
  ]);
  if (!amb.ok || !refs.ok) return null;

  const byCode = {};
  (refs.data || []).forEach((r) => {
    const d = r.user_data || {};
    const key = String(d.referred_by || '').toUpperCase();
    if (!byCode[key]) byCode[key] = [];
    byCode[key].push(d);
  });

  return (amb.data || []).map((row) => {
    const ud = row.user_data || {};
    const list = byCode[String(ud.referral_code || '').toUpperCase()] || [];
    const paid = list.filter((d) => d.status === 'active');
    return {
      id: row.id,
      profile: ud,
      total: list.length,
      paid: paid.length,
      unpaid: list.length - paid.length,
      earned: paid.reduce((s, d) => s + (Number(d.amb_commission) || 0), 0),
      balance: Number(ud.ambBalance) || 0,
      withdrawn: Number(ud.total_withdrawn) || 0
    };
  }).sort((a, b) => b.paid - a.paid || b.total - a.total);
}

export const onRequestPost = async ({ request, env }) => {
  try {
    if (!env.SUPABASE_SERVICE_ROLE_KEY) return json({ success: false, error: 'Server is not configured' }, 500);

    const admin = await adminUser(env, request);
    if (!admin) return json({ success: false, error: 'Forbidden' }, 403);

    const body = await request.json().catch(() => ({}));
    const action = String(body.action || '');

    if (action === 'ping') return json({ success: true, email: admin.email });

    if (action === 'ambassadors') {
      const list = await listAmbassadors(env);
      if (!list) return json({ success: false, error: 'Could not load ambassadors' }, 502);
      return json({ success: true, ambassadors: list });
    }

    if (action === 'withdrawals') {
      const r = await rest(env, 'pending?select=id,pending_pay&pending_pay->>type=eq.ambassador');
      if (!r.ok) return json({ success: false, error: 'Could not load withdrawals' }, 502);
      return json({ success: true, withdrawals: r.data || [] });
    }

    if (action === 'paid') {
      const r = await rest(env, 'completepay?select=id,complete_pay,date_complet&complete_pay->>type=eq.ambassador&order=date_complet.desc&limit=200');
      if (!r.ok) return json({ success: false, error: 'Could not load history' }, 502);
      return json({ success: true, paid: r.data || [] });
    }

    const id = String(body.id || '').trim();
    if (!id) return json({ success: false, error: 'id is required' }, 400);

    if (action === 'remove') {
      const r = await fetch(root(env) + '/rest/v1/pending?id=eq.' + encodeURIComponent(id) + '&pending_pay->>type=eq.ambassador', {
        method: 'DELETE',
        headers: hdr(env)
      });
      return r.ok ? json({ success: true }) : json({ success: false, error: 'Could not delete' }, 502);
    }

    if (action === 'pay') {
      const pendingRes = await rest(env, 'pending?select=pending_pay&id=eq.' + encodeURIComponent(id));
      const pay = pendingRes.data && pendingRes.data[0] ? pendingRes.data[0].pending_pay || {} : {};

      const rpc = await fetch(root(env) + '/rest/v1/rpc/amb_pay_withdrawal', {
        method: 'POST',
        headers: hdr(env),
        body: JSON.stringify({ p_id: id, p_admin: admin.email })
      });
      const out = await rpc.json().catch(() => ({}));

      if (!rpc.ok || !out || !out.ok) {
        const messages = {
          not_found: 'This request is no longer pending.',
          insufficient: 'Ambassador balance is lower than the amount requested.',
          no_user: 'Ambassador profile was not found.',
          not_ambassador: 'This is not an ambassador request.'
        };
        return json({ success: false, error: messages[out && out.error] || 'Payment could not be recorded' }, 409);
      }

      let emailSent = false;
      try {
        const mail = await fetch(new URL('/api/congr', request.url).toString(), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            full_name: pay.user_name || 'Ambassador',
            account_number: pay.account_number || '',
            account_name: pay.account_name || '',
            amount: pay.amount || 0,
            email: pay.user_email || '',
            paid_date: out.paid_date,
            bank_name: pay.bank_name || ''
          })
        });
        const mailOut = await mail.json().catch(() => ({}));
        emailSent = !!(mailOut && mailOut.success);
      } catch (e) {}

      return json({ success: true, amount: out.amount, balance: out.balance, emailSent });
    }

    return json({ success: false, error: 'Unknown action' }, 400);
  } catch (err) {
    return json({ success: false, error: 'Server error' }, 500);
  }
};

export const onRequestOptions = async () => new Response(null, { status: 204, headers: CORS });
