import { getSiteUrl } from '../../lib/seo';

const siteUrl = getSiteUrl();

export const metadata = {
  title: 'System Status',
  description:
    'Monitor JanSahayak AI backend health, scheme catalog readiness, and API uptime in realtime.',
  alternates: {
    canonical: '/status',
  },
  openGraph: {
    title: 'System Status | JanSahayak AI',
    description: 'Realtime status dashboard for JanSahayak AI services and data health.',
    url: `${siteUrl}/status`,
  },
};

export default function StatusLayout({ children }) {
  return children;
}
