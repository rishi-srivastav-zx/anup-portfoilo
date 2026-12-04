import type { MetadataRoute } from 'next';
import { getProductionSiteUrl } from '@/lib/sitemap/config';

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getProductionSiteUrl();

  const disallowedRoutes = [
    '/dashboard/',
    '/api/',
    '/login',
    '/login-page',
    '/hero-section',
  ];

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: disallowedRoutes,
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
