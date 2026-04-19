const BACKEND_BASE_URL = process.env.BACKEND_URL || (process.env.NODE_ENV === 'development' ? 'http://127.0.0.1:8000' : '');
export const runtime = 'nodejs';

function getTargetUrl(request, pathSegments) {
  if (!BACKEND_BASE_URL) {
    throw new Error('BACKEND_URL must be set in production to proxy API requests.');
  }

  const pathname = `/${(pathSegments || []).filter(Boolean).join('/')}`;
  return new URL(`${pathname}${request.nextUrl.search}`, BACKEND_BASE_URL.replace(/\/$/, ''));
}

async function proxyRequest(request, context) {
  const params = await context?.params;
  const targetUrl = getTargetUrl(request, params?.path || []);
  const headers = new Headers(request.headers);
  headers.delete('host');
  headers.delete('connection');
  headers.delete('content-length');
  headers.delete('accept-encoding');

  const hasBody = !['GET', 'HEAD'].includes(request.method);
  const body = hasBody ? Buffer.from(await request.arrayBuffer()) : undefined;

  const response = await fetch(targetUrl, {
    method: request.method,
    headers,
    body,
  });

  const responseHeaders = new Headers(response.headers);
  responseHeaders.delete('content-encoding');
  responseHeaders.delete('transfer-encoding');

  return new Response(response.body, {
    status: response.status,
    headers: responseHeaders,
  });
}

export async function GET(request, context) {
  return proxyRequest(request, context);
}

export async function POST(request, context) {
  return proxyRequest(request, context);
}

export async function PUT(request, context) {
  return proxyRequest(request, context);
}

export async function PATCH(request, context) {
  return proxyRequest(request, context);
}

export async function DELETE(request, context) {
  return proxyRequest(request, context);
}

export async function OPTIONS(request, context) {
  return proxyRequest(request, context);
}