const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';

async function requestJson(path, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeout ?? 12000);

  try {
    const response = await fetch(`${BASE_URL}${path}`, {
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