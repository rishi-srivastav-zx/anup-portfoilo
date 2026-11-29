import type { MetadataRoute } from 'next';
import { getProductionSiteUrl } from '@/lib/sitemap/config';

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getProductionSiteUrl();

  const disallowedRoutes = [
    '/dashboard/',
    '/api/',
    '/login-page',
    '/login',
    '/hero-section',
  ];

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: disallowedRoutes,
      },
      {
        userAgent: ['Googlebot', 'Googlebot-Image', 'Bingbot'],
        allow: '/',
        disallow: disallowedRoutes,
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
