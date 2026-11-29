import { NextResponse } from 'next/server';
import {
  SITEMAP_REVALIDATE_SECONDS,
  getProductionSiteUrl,
} from '@/lib/sitemap/config';
import { getAllSitemapEntries } from '@/lib/sitemap/fetchers';
import {
  buildSitemapIndexXml,
  buildUrlsetXml,
  paginateEntriesForSitemaps,
} from '@/lib/sitemap/xml';

export const revalidate = 3600;

export async function GET() {
  const siteUrl = getProductionSiteUrl();
  const entries = await getAllSitemapEntries(siteUrl);
  const chunks = paginateEntriesForSitemaps(entries);

  let xml: string;

  if (chunks.length <= 1) {
    xml = buildUrlsetXml(chunks[0] ?? []);
  } else {
    const indexEntries = chunks.map((chunk, idx) => {
      const latestMod = chunk
        .map((item) => item.lastmod)
        .filter((d): d is string => Boolean(d))
        .sort()
        .at(-1);

      return {
        loc: `${siteUrl}/sitemap/${idx + 1}.xml`,
        ...(latestMod ? { lastmod: latestMod } : {}),
      };
    });
    xml = buildSitemapIndexXml(indexEntries);
  }

  return new NextResponse(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': `public, s-maxage=${SITEMAP_REVALIDATE_SECONDS}, stale-while-revalidate=86400`,
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
