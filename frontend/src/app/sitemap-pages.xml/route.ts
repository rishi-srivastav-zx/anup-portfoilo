import { NextResponse } from 'next/server';
import {
  SITEMAP_REVALIDATE_SECONDS,
  getProductionSiteUrl,
  getStaticSitemapEntries,
} from '@/lib/sitemap/config';
import { buildUrlsetXml, deduplicateEntries } from '@/lib/sitemap/xml';

export const revalidate = 3600;

export async function GET() {
  const siteUrl = getProductionSiteUrl();
  const entries = deduplicateEntries(getStaticSitemapEntries(siteUrl));
  const xml = buildUrlsetXml(entries);

  return new NextResponse(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': `public, s-maxage=${SITEMAP_REVALIDATE_SECONDS}, stale-while-revalidate=86400`,
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
