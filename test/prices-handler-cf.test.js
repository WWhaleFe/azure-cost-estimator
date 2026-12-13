// Cloudflare Pages 핸들러 테스트 (표준 Request/Response, fetch 목)
import { describe, it, expect, vi, afterEach } from 'vitest';
import { onRequest } from '../functions/api/prices.js';

const TARGET = 'https://prices.azure.com/api/retail/prices?api-version=2023-01-01-preview&$top=1';
const CACHE_CONTROL = 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400';
const call = (target, method = 'GET') => {
  const url = new URL('https://app.example.com/api/prices');
  if (target !== undefined) url.searchParams.set('url', target);
  return onRequest({ request: new Request(url, { method }) });
};
const expectCors = (response) => {
  expect(response.headers.get('access-control-allow-origin')).toBe('*');
  expect(response.headers.get('access-control-allow-methods')).toBe('GET, HEAD, OPTIONS');
  expect(response.headers.get('access-control-allow-headers')).toBe('Content-Type');
};
const expectJsonError = async (response, status, body) => {
  expect(response.status).toBe(status);
  expect(response.headers.get('content-type')).toBe('application/json; charset=utf-8');
  expect(await response.json()).toEqual(body);
};

afterEach(() => { vi.restoreAllMocks(); });

describe('Cloudflare /api/prices 보안/유효성', () => {
  it.each([undefined, ''])('url 누락 또는 빈 값(%s) → 400', async (target) => {
    await expectJsonError(await call(target), 400, { error: 'missing url query param' });
  });
  it('URL 파싱 실패 → 400', async () => {
    await expectJsonError(await call('invalid'), 400, { error: 'invalid url' });
  });
  it.each(['https://evil.example.com/x', 'http://prices.azure.com/api/retail/prices'])(
    '허용하지 않는 host 또는 protocol(%s) → 403', async (target) => {
      const spy = vi.spyOn(globalThis, 'fetch');
      await expectJsonError(await call(target), 403, {
        error: 'host not allowed: only https://prices.azure.com',
      });
      expect(spy).not.toHaveBeenCalled();
    },
  );
  it.each(['POST', 'PUT', 'PATCH', 'DELETE'])('%s → 405 + Allow', async (method) => {
    const response = await call(undefined, method);
    expect(response.headers.get('allow')).toBe('GET, HEAD, OPTIONS');
    await expectJsonError(response, 405, { error: 'method not allowed' });
  });
  it('OPTIONS → 204 + CORS + 본문 없음', async () => {
    const response = await call(undefined, 'OPTIONS');
    expect(response.status).toBe(204);
    expectCors(response);
    expect(response.body).toBeNull();
  });
  it('HEAD 도 URL 검증 적용', async () => {
    await expectJsonError(await call(undefined, 'HEAD'), 400, { error: 'missing url query param' });
    await expectJsonError(await call('https://evil.example.com/x', 'HEAD'), 403, {
      error: 'host not allowed: only https://prices.azure.com',
    });
  });
});

describe('Cloudflare /api/prices 프록시(fetch 목)', () => {
  it('GET → 스트림 직접 전달 + 상태/본문/캐시/CORS', async () => {
    const body = JSON.stringify({ Items: [{ armSkuName: 'X', unitPrice: 1 }] });
    const upstream = new Response(body, { status: 200 });
    const readSpy = vi.spyOn(upstream, 'text');
    const spy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(upstream);
    const response = await call(TARGET);
    expect(spy).toHaveBeenCalledWith(TARGET, { headers: { Accept: 'application/json' } });
    expect(response.status).toBe(200);
    expect(response.body).toBe(upstream.body);
    expect(readSpy).not.toHaveBeenCalled();
    expect(response.headers.get('content-type')).toBe('application/json; charset=utf-8');
    expect(response.headers.get('cache-control')).toBe(CACHE_CONTROL);
    expectCors(response);
    expect(await response.text()).toBe(body);
  });
  it('업스트림 404 상태와 본문 전달', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{"error":"not found"}', { status: 404 }));
    const response = await call(TARGET);
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: 'not found' });
    expect(response.headers.get('cache-control')).toBe(CACHE_CONTROL);
    expectCors(response);
  });
  it.each([undefined, '42'])('HEAD → 본문 없이 상태/헤더 전달(content-length: %s)', async (length) => {
    const upstream = new Response('{"Items":[]}', {
      status: 202,
      headers: length === undefined ? {} : { 'content-length': length },
    });
    const readSpy = vi.spyOn(upstream, 'text');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(upstream);
    const response = await call(TARGET, 'HEAD');
    expect(response.status).toBe(202);
    expect(response.body).toBeNull();
    expect(await response.text()).toBe('');
    expect(upstream.bodyUsed).toBe(false);
    expect(readSpy).not.toHaveBeenCalled();
    expect(response.headers.get('content-length')).toBe(length ?? null);
    expect(response.headers.get('content-type')).toBe('application/json; charset=utf-8');
    expect(response.headers.get('cache-control')).toBe(CACHE_CONTROL);
    expectCors(response);
  });
  it.each([new Error('boom'), 'boom'])('fetch 예외(%s) → 502 + detail', async (error) => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(error);
    await expectJsonError(await call(TARGET), 502, { error: 'upstream fetch failed', detail: 'boom' });
  });
});
