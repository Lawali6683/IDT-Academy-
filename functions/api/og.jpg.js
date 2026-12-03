const SOURCE = 'https://i.imgur.com/uTcHfEi.png';

export const onRequestGet = async ({ request, waitUntil }) => {
  const cache = caches.default;
  const key = new Request(new URL(request.url).origin + '/api/og.jpg');

  const cached = await cache.match(key);
  if (cached) return cached;

  let res = null;
  try {
    res = await fetch(SOURCE, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      cf: { cacheEverything: true, image: { width: 1200, height: 630, fit: 'cover', quality: 80, format: 'jpeg' } }
    });
    if (!res.ok) res = null;
  } catch (err) {
    res = null;
  }

  if (!res) {
    try {
      res = await fetch(SOURCE, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    } catch (err) {
      res = null;
    }
  }

  if (!res || !res.ok) {
    return new Response('Image unavailable', { status: 502 });
  }

  const out = new Response(res.body, {
    status: 200,
    headers: {
      'Content-Type': res.headers.get('Content-Type') || 'image/jpeg',
      'Cache-Control': 'public, max-age=86400',
      'Access-Control-Allow-Origin': '*'
    }
  });

  waitUntil(cache.put(key, out.clone()));
  return out;
};
