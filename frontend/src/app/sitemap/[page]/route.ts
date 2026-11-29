import { NextResponse } from 'next/server';
import {
  SITEMAP_REVALIDATE_SECONDS,
  getProductionSiteUrl,
} from '@/lib/sitemap/config';
import { getAllSitemapEntries } from '@/lib/sitemap/fetchers';
import { buildUrlsetXml, paginateEntriesForSitemaps } from '@/lib/sitemap/xml';

export const revalidate = 3600;

interface SitemapPageContext {
  params: Promise<{ page: string }>;
}

export async function GET(_request: Request, context: SitemapPageContext) {
  const { page } = await context.params;
  const match = /^(\d+)(?:\.xml)?$/.exec(page);
  if (!match) {
    return new NextResponse('Invalid sitemap page', { status: 404 });
  }

  const pageNumber = Number.parseInt(match[1], 10);
  if (!Number.isFinite(pageNumber) || pageNumber < 1) {
    return new NextResponse('Sitemap page out of range', { status: 404 });
  }

  const siteUrl = getProductionSiteUrl();
  const entries = await getAllSitemapEntries(siteUrl);
  const chunks = paginateEntriesForSitemaps(entries);

  const chunk = chunks[pageNumber - 1];
  if (!chunk) {
    return new NextResponse('Sitemap page not found', { status: 404 });
  }

  const xml = buildUrlsetXml(chunk);

  return new NextResponse(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': `public, s-maxage=${SITEMAP_REVALIDATE_SECONDS}, stale-while-revalidate=86400`,
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
