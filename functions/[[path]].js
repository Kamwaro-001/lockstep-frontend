export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);

  if (!url.pathname.startsWith('/v1/') && !url.pathname.startsWith('/p/')) {
    return context.next();
  }

  const configuredOrigin = env.LOCKSTEP_BACKEND_URL;
  if (!configuredOrigin) {
    return new Response('LOCKSTEP_BACKEND_URL is not configured', { status: 503 });
  }

  let backendOrigin;
  try {
    backendOrigin = new URL(configuredOrigin);
  } catch {
    return new Response('LOCKSTEP_BACKEND_URL must be a valid HTTPS URL', { status: 503 });
  }
  if (backendOrigin.protocol !== 'https:') {
    return new Response('LOCKSTEP_BACKEND_URL must use HTTPS', { status: 503 });
  }

  const targetUrl = new URL(`${url.pathname}${url.search}`, backendOrigin);
  const headers = new Headers(request.headers);
  headers.delete('host');
  headers.set('X-Forwarded-Host', url.host);
  headers.set('X-Forwarded-Proto', 'https');

  const proxyRequest = new Request(targetUrl, {
    method: request.method,
    headers,
    body: request.method !== 'GET' && request.method !== 'HEAD' ? request.body : null,
    redirect: 'manual',
  });

  return fetch(proxyRequest);
}
