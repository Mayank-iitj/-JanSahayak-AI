const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || '/api/backend';

function buildUrl(path, query = {}) {
  const searchParams = new URLSearchParams();

  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === '') {
      continue;
    }
    searchParams.set(key, String(value));
  }

  const normalizedBase = BASE_URL.replace(/\/$/, '');
  const search = searchParams.toString();

  if (normalizedBase.startsWith('http://') || normalizedBase.startsWith('https://')) {
    const url = new URL(path, `${normalizedBase}/`);
    if (search) {
      url.search = search;
    }
    return url.toString();
  }

  return `${normalizedBase}${path}${search ? `?${search}` : ''}`;
}

async function requestJson(path, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeout ?? 12000);
  const query = options.query || {};

  try {
    const response = await fetch(buildUrl(path, query), {
      ...options,
      signal: controller.signal,
      headers: {
        ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
        ...(options.headers || {}),
      },
    });

    const payload = await response.json();
    if (!response.ok) {
      throw new Error(payload?.detail || payload?.error || 'Request failed');
    }
    return payload;
  } finally {
    clearTimeout(timeout);
  }
}

export async function healthCheck() {
  return requestJson('/health');
}

export async function getAppStatus() {
  return requestJson('/');
}

export async function listSchemes({ forceRefresh = false } = {}) {
  return requestJson('/schemes', {
    query: forceRefresh ? { force_refresh: 'true' } : {},
  });
}

export async function getOfficialResources({ query = '', limit = 30, forceRefresh = false } = {}) {
  return requestJson('/official-resources', {
    query: {
      query,
      limit,
      force_refresh: forceRefresh ? 'true' : 'false',
    },
  });
}

export async function analyzeUser(profile) {
  return requestJson('/analyze-user', {
    method: 'POST',
    body: JSON.stringify(profile),
  });
}

export async function simplifyDocument({ text, file, language = 'en' }) {
  const formData = new FormData();
  if (text) {
    formData.append('text', text);
  }
  if (file) {
    formData.append('file', file);
  }
  formData.append('language', language);

  return requestJson('/simplify-doc', {
    method: 'POST',
    body: formData,
  });
}

export async function translateText(text, targetLanguage = 'en') {
  return requestJson('/translate', {
    method: 'POST',
    body: JSON.stringify({ text, target_language: targetLanguage }),
  });
}