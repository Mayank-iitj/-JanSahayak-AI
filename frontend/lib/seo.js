const FALLBACK_SITE_URL = 'http://localhost:3000';

function normalizeSiteUrl(value) {
  if (!value || typeof value !== 'string') {
    return FALLBACK_SITE_URL;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return FALLBACK_SITE_URL;
  }

  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  try {
    return new URL(withProtocol).toString().replace(/\/$/, '');
  } catch {
    return FALLBACK_SITE_URL;
  }
}

export function getSiteUrl() {
  const configured = process.env.NEXT_PUBLIC_APP_URL || process.env.NEXTAUTH_URL || '';
  const vercelUrl = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '';
  return normalizeSiteUrl(configured || vercelUrl || FALLBACK_SITE_URL);
}

export const siteConfig = {
  name: 'JanSahayak AI',
  shortName: 'JanSahayak',
  title: 'JanSahayak AI | AI Government Scheme Insights for India',
  description:
    'JanSahayak AI helps people in India quickly discover government schemes, get AI eligibility insights, and simplify complex welfare documents in Hindi, Hinglish, and English.',
  keywords: [
    'jansahayak',
    'jansahayak ai',
    'government schemes india',
    'eligibility checker',
    'welfare schemes',
    'scheme finder india',
    'ai scheme insights',
    'document simplifier',
    'hindi scheme assistant',
    'benefits assistant india',
  ],
  locale: 'en_IN',
};
