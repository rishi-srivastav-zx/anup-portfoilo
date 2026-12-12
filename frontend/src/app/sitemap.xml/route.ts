import { NextResponse } from 'next/server';
import {
  SITEMAP_REVALIDATE_SECONDS,
  SitemapIndexEntry,
  getProductionSiteUrl,
} from '@/lib/sitemap/config';
import { fetchAllPublishedBlogEntries } from '@/lib/sitemap/fetchers';
import { buildSitemapIndexXml } from '@/lib/sitemap/xml';

export const revalidate = 3600;

export async function GET() {
  const siteUrl = getProductionSiteUrl();
  const blogEntries = await fetchAllPublishedBlogEntries(siteUrl);

  const latestBlogMod = blogEntries
    .map((b) => b.lastmod)
    .filter((d): d is string => Boolean(d))
    .sort()
    .at(-1);

  const indexEntries: SitemapIndexEntry[] = [
    {
      loc: `${siteUrl}/sitemap-pages.xml`,
      ...(latestBlogMod ? { lastmod: latestBlogMod } : {}),
    },
    {
      loc: `${siteUrl}/sitemap-blogs.xml`,
      ...(latestBlogMod ? { lastmod: latestBlogMod } : {}),
    },
  ];

  const xml = buildSitemapIndexXml(indexEntries);

  return new NextResponse(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': `public, s-maxage=${SITEMAP_REVALIDATE_SECONDS}, stale-while-revalidate=86400`,
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
