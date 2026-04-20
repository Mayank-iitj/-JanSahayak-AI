import { getSiteUrl } from '../../lib/seo';

const siteUrl = getSiteUrl();

export const metadata = {
  title: 'AI Insights Hub',
  description:
    'Quick-access AI insights hub for JanSahayak with links to eligibility analysis, document simplification, scheme exploration, and live system status.',
  alternates: {
    canonical: '/ai-insights',
  },
  openGraph: {
    title: 'AI Insights Hub | JanSahayak AI',
    description:
      'Open every core JanSahayak AI workflow from one place: eligibility insights, document simplification, schemes, and status.',
    url: `${siteUrl}/ai-insights`,
  },
};

export default function AIInsightsLayout({ children }) {
  return children;
}
