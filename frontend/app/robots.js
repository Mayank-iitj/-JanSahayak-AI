import { getSiteUrl } from '../lib/seo';

export default function robots() {
  const siteUrl = getSiteUrl();

  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/ai-insights', '/schemes', '/status', '/signin'],
        disallow: ['/dashboard', '/simplifier', '/history', '/api/'],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
