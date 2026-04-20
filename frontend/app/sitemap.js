import { getSiteUrl } from '../lib/seo';

export default function sitemap() {
  const siteUrl = getSiteUrl();
  const lastModified = new Date();

  return [
    {
      url: `${siteUrl}/`,
      lastModified,
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: `${siteUrl}/ai-insights`,
      lastModified,
      changeFrequency: 'daily',
      priority: 0.95,
    },
    {
      url: `${siteUrl}/schemes`,
      lastModified,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${siteUrl}/status`,
      lastModified,
      changeFrequency: 'hourly',
      priority: 0.7,
    },
    {
      url: `${siteUrl}/signin`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.2,
    },
  ];
}
