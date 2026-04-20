import { getSiteUrl } from '../../lib/seo';

const siteUrl = getSiteUrl();

export const metadata = {
  title: 'Government Schemes Catalog',
  description:
    'Browse JanSahayak AI government schemes catalog with official links, category filters, and deterministic updates for India.',
  alternates: {
    canonical: '/schemes',
  },
  openGraph: {
    title: 'Government Schemes Catalog | JanSahayak AI',
    description:
      'Discover Indian welfare and support schemes using a searchable, structured catalog backed by JanSahayak AI.',
    url: `${siteUrl}/schemes`,
  },
};

export default function SchemesLayout({ children }) {
  return children;
}
