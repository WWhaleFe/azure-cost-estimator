// ================================================================
// functions/api/prices.js - Cloudflare Pages 프록시 (Azure Retail Prices API 전용)
// ----------------------------------------------------------------
// 목적: Cloudflare Pages 에서 같은 오리진(/api/prices)으로 가격을 조회한다.
//       무료 CPU 한도를 아끼도록 업스트림 본문을 스트림으로 전달한다.
// 보안: HTTPS 와 prices.azure.com 만 허용해 오픈 프록시 악용을 막는다.
// 사용: GET|HEAD /api/prices?url=<prices.azure.com 전체 URL(encodeURIComponent)>
// ================================================================
const ALLOWED_HOST = 'prices.azure.com';
const ALLOWED_METHODS = 'GET, HEAD, OPTIONS';
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': ALLOWED_METHODS,
  'Access-Control-Allow-Headers': 'Content-Type',
};

export async function onRequest(context) {
  const { request } = context;
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  const isHead = request.method === 'HEAD';
  if (request.method !== 'GET' && !isHead) {
    return jsonError(405, { error: 'method not allowed' }, { Allow: ALLOWED_METHODS });
  }

  const target = new URL(request.url).searchParams.get('url');
  if (!target) {
    return jsonError(400, { error: 'missing url query param' });
  }
  let u;
  try {
    u = new URL(target);
  } catch {
    return jsonError(400, { error: 'invalid url' });
  }
  if (u.protocol !== 'https:' || u.hostname !== ALLOWED_HOST) {
    return jsonError(403, { error: `host not allowed: only https://${ALLOWED_HOST}` });
  }

  try {
    const upstream = await fetch(u.toString(), { headers: { Accept: 'application/json' } });
    const headers = new Headers({
      ...CORS_HEADERS,
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400',
    });
    if (isHead && upstream.headers.has('content-length')) {
      headers.set('Content-Length', upstream.headers.get('content-length'));
    }
    return new Response(isHead ? null : upstream.body, { status: upstream.status, headers });
  } catch (err) {
    return jsonError(502, { error: 'upstream fetch failed', detail: String((err && err.message) || err) });
  }
}

function jsonError(status, body, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...headers, 'Content-Type': 'application/json; charset=utf-8' },
  });
}
