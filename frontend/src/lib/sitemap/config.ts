export interface SitemapEntry {
  loc: string;
  lastmod?: string;
  changefreq?: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never';
  priority?: number;
}

export interface SitemapIndexEntry {
  loc: string;
  lastmod?: string;
}

export const SITEMAP_MAX_URLS = 50_000;
export const SITEMAP_MAX_BYTES = 45 * 1024 * 1024; // Safe margin below Google's 50MB uncompressed cap
export const SITEMAP_REVALIDATE_SECONDS = 3600;

export const EXCLUDED_PATH_PREFIXES = [
  '/dashboard',
  '/api',
  '/login',
  '/login-page',
  '/hero-section',
] as const;

const LOCAL_HOST_RE = /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(:\d+)?(\/|$)/i;

/**
 * Resolves the canonical production origin for sitemap and robots.txt.
 * Never returns localhost, loopback, or development origins.
 */
export function getProductionSiteUrl(): string {
  const candidates = [
    process.env.NEXT_PUBLIC_PRODUCTION_URL,
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.NEXT_PUBLIC_BASE_URL,
  ];

  for (const candidate of candidates) {
    if (!candidate || typeof candidate !== 'string') continue;
    const trimmed = candidate.trim().replace(/\/+$/, '');
    if (!trimmed || LOCAL_HOST_RE.test(trimmed)) continue;
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return `${parsed.protocol}//${parsed.host}`;
      }
    } catch {
      // Ignore invalid URL candidate
    }
  }

  return 'https://anuprawat.com';
}

/**
 * Checks whether a pathname is excluded from public indexing.
 */
export function isExcludedPath(pathname: string): boolean {
  const normalized = pathname.startsWith('/') ? pathname : `/${pathname}`;
  return EXCLUDED_PATH_PREFIXES.some(
    (prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`)
  );
}

/**
 * Returns canonical static public routes for the portfolio.
 */
export function getStaticSitemapEntries(siteUrl: string): SitemapEntry[] {
  return [
    {
      loc: `${siteUrl}/`,
      changefreq: 'weekly',
      priority: 1.0,
    },
    {
      loc: `${siteUrl}/blog`,
      changefreq: 'daily',
      priority: 0.9,
    },
    {
      loc: `${siteUrl}/privacy-policy`,
      lastmod: '2026-11-06T00:00:00.000Z',
      changefreq: 'yearly',
      priority: 0.3,
    },
    {
      loc: `${siteUrl}/terms-and-conditions`,
      lastmod: '2026-11-06T00:00:00.000Z',
      changefreq: 'yearly',
      priority: 0.3,
    },
  ];
}
