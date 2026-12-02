const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Max-Age': '86400'
};

function json(data, status) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...CORS }
  });
}

function digits(n) {
  let out = '';
  for (let i = 0; i < n; i++) out += Math.floor(Math.random() * 10);
  return out;
}

function clean(v, max) {
  return String(v == null ? '' : v).trim().slice(0, max || 200);
}

function buildApi(env) {
  const root = (env.SUPABASE_URL || 'https://orhgklhfltsfdumrrhup.supabase.co').replace(/\/$/, '');
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  const h = { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' };

  return {
    findBy: async (field, value) => {
      const res = await fetch(root + '/rest/v1/user_profiles?select=id&user_data->>' + field + '=eq.' + encodeURIComponent(value), { headers: h });
      const arr = await res.json().catch(() => []);
      return Array.isArray(arr) && arr.length ? arr[0] : null;
    },
    createAuthUser: (email, password, meta) =>
      fetch(root + '/auth/v1/admin/users', {
        method: 'POST',
        headers: h,
        body: JSON.stringify({ email, password, email_confirm: true, user_metadata: meta })
      }),
    deleteAuthUser: (id) => fetch(root + '/auth/v1/admin/users/' + encodeURIComponent(id), { method: 'DELETE', headers: h }),
    insertProfile: (id, userData) =>
      fetch(root + '/rest/v1/user_profiles', {
        method: 'POST',
        headers: Object.assign({ Prefer: 'return=minimal' }, h),
        body: JSON.stringify({ id, user_data: userData })
      })
  };
}

async function unique(api, field, make) {
  for (let i = 0; i < 10; i++) {
    const v = make();
    if (!(await api.findBy(field, v))) return v;
  }
  return make() + Date.now().toString().slice(-3);
}

export const onRequestOptions = async () => new Response(null, { status: 204, headers: CORS });

export const onRequestPost = async ({ request, env }) => {
  if (!env.SUPABASE_SERVICE_ROLE_KEY) {
    return json({ error: 'Server is not configured.' }, 500);
  }

  let body;
  try {
    body = await request.json();
  } catch (err) {
    return json({ error: 'Invalid request.' }, 400);
  }

  const fullName = clean(body.full_name, 100);
  const email = clean(body.email, 150).toLowerCase();
  const phone = clean(body.phone, 20);
  const password = String(body.password || '');
  const gender = clean(body.gender, 20) || 'N/A';
  const country = clean(body.country, 60) || 'N/A';
  const state = clean(body.state, 60) || 'N/A';
  const lga = clean(body.lga, 80) || 'N/A';
  const address = clean(body.address, 250) || 'N/A';
  const photoUrl = clean(body.photo_url, 300);
  const ambType = ['State', 'LGA', 'Community', 'Campus'].includes(body.ambassador_type) ? body.ambassador_type : 'Community';
  const socials = {};
  ['facebook', 'instagram', 'tiktok', 'whatsapp', 'x', 'youtube', 'telegram', 'snapchat'].forEach((k) => {
    const v = clean(body.socials && body.socials[k], 200);
    if (v) socials[k] = v;
  });

  if (fullName.length < 3) return json({ error: 'Please enter your full name.' }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: 'A valid email address is required.' }, 400);
  if (phone.length < 7) return json({ error: 'A valid phone number is required.' }, 400);
  if (password.length < 6) return json({ error: 'Password must be at least 6 characters.' }, 400);
  if (body.agreed !== true) return json({ error: 'You must accept the Ambassador agreement.' }, 400);
  if (!/^https:\/\/i\.imgur\.com\//.test(photoUrl)) return json({ error: 'Please add your photo.' }, 400);

  const api = buildApi(env);

  if (await api.findBy('email', email)) {
    return json({ error: 'This email is already registered. Please log in instead.' }, 409);
  }

  let authId = null;
  try {
    const authRes = await api.createAuthUser(email, password, { full_name: fullName, account_type: 'ambassador' });
    const authData = await authRes.json().catch(() => ({}));
    if (authRes.status >= 400 || !authData.id) {
      return json({ error: 'Could not create your account. Please try again.' }, 500);
    }
    authId = authData.id;

    const academyId = await unique(api, 'academy_id', () => 'IDTA/23/' + digits(6));
    const referralCode = await unique(api, 'referral_code', () => 'amb' + digits(5));
    const ambCardId = await unique(api, 'amb_card_id', () => 'IDTA/AMB/' + digits(6));
    const now = new Date().toISOString();

    const userData = {
      academy_id: academyId,
      amb_card_id: ambCardId,
      full_name: fullName,
      email: email,
      phone: phone,
      gender: gender,
      country: country,
      state: state,
      lga: lga,
      address: address,
      photo_url: photoUrl,
      socials: socials,
      ambassador_type: ambType,
      account_type: 'ambassador',
      amb: 'yes',
      ambassador: 'yes',
      ambBalance: 0,
      referral_code: referralCode,
      referral_link: 'https://www.idtacademy.com.ng/index/ref/' + referralCode,
      referred_by: 'N/A',
      referral_bonus: 0,
      total_withdrawn: 0,
      transactions: [],
      agreement_accepted: true,
      agreement_date: now,
      date_registered: now,
      status: 'active',
      created_at: now
    };

    const ins = await api.insertProfile(authId, userData);
    if (ins.status >= 400) {
      await api.deleteAuthUser(authId);
      return json({ error: 'Could not save your account. Please try again.' }, 502);
    }

    return json({ success: true, user: Object.assign({}, userData, { id: authId }) }, 201);
  } catch (err) {
    if (authId) {
      try { await api.deleteAuthUser(authId); } catch (e) {}
    }
    return json({ error: 'Registration failed. Please try again.' }, 500);
  }
};
