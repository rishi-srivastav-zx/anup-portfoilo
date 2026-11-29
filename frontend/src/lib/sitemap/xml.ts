import {
  SITEMAP_MAX_BYTES,
  SITEMAP_MAX_URLS,
  SitemapEntry,
  SitemapIndexEntry,
} from './config';

const XML_HEADER = '<?xml version="1.0" encoding="UTF-8"?>';
const SITEMAP_NS = 'http://www.sitemaps.org/schemas/sitemap/0.9';

/**
 * Escapes special XML characters in URLs and text nodes.
 */
export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Formats a date input into W3C Datetime (ISO-8601 UTC) format.
 */
export function formatW3cDate(value?: string | Date | null): string | undefined {
  if (!value) return undefined;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return undefined;
  return date.toISOString();
}

/**
 * Deduplicates sitemap entries by canonical URL, retaining the newest lastmod.
 */
export function deduplicateEntries(entries: SitemapEntry[]): SitemapEntry[] {
  const map = new Map<string, SitemapEntry>();

  for (const entry of entries) {
    const existing = map.get(entry.loc);
    if (!existing) {
      map.set(entry.loc, entry);
      continue;
    }

    const existingTime = existing.lastmod ? Date.parse(existing.lastmod) : 0;
    const nextTime = entry.lastmod ? Date.parse(entry.lastmod) : 0;
    if (nextTime > existingTime) {
      map.set(entry.loc, entry);
    }
  }

  return Array.from(map.values());
}

function serializeUrlNode(entry: SitemapEntry): string {
  const lines = [`  <url>`, `    <loc>${escapeXml(entry.loc)}</loc>`];
  if (entry.lastmod) {
    lines.push(`    <lastmod>${escapeXml(entry.lastmod)}</lastmod>`);
  }
  if (entry.changefreq) {
    lines.push(`    <changefreq>${entry.changefreq}</changefreq>`);
  }
  if (typeof entry.priority === 'number') {
    lines.push(`    <priority>${entry.priority.toFixed(1)}</priority>`);
  }
  lines.push(`  </url>`);
  return lines.join('\n');
}

/**
 * Builds a valid XML urlset document with an optional XSL stylesheet reference.
 */
export function buildUrlsetXml(
  entries: SitemapEntry[],
  stylesheetPath = '/sitemap.xsl'
): string {
  const stylesheetPi = stylesheetPath
    ? `<?xml-stylesheet type="text/xsl" href="${escapeXml(stylesheetPath)}"?>\n`
    : '';
  const body = entries.map(serializeUrlNode).join('\n');

  return [
    XML_HEADER,
    `${stylesheetPi}<urlset xmlns="${SITEMAP_NS}">`,
    body,
    `</urlset>`,
    '',
  ].join('\n');
}

/**
 * Builds a valid XML sitemapindex document for large (>50,000 URL) sites.
 */
export function buildSitemapIndexXml(
  sitemaps: SitemapIndexEntry[],
  stylesheetPath = '/sitemap.xsl'
): string {
  const stylesheetPi = stylesheetPath
    ? `<?xml-stylesheet type="text/xsl" href="${escapeXml(stylesheetPath)}"?>\n`
    : '';

  const body = sitemaps
    .map((item) => {
      const lines = [`  <sitemap>`, `    <loc>${escapeXml(item.loc)}</loc>`];
      if (item.lastmod) {
        lines.push(`    <lastmod>${escapeXml(item.lastmod)}</lastmod>`);
      }
      lines.push(`  </sitemap>`);
      return lines.join('\n');
    })
    .join('\n');

  return [
    XML_HEADER,
    `${stylesheetPi}<sitemapindex xmlns="${SITEMAP_NS}">`,
    body,
    `</sitemapindex>`,
    '',
  ].join('\n');
}

/**
 * Splits sitemap entries into chunks respecting Google's 50,000 URL and ~50MB limits.
 */
export function paginateEntriesForSitemaps(entries: SitemapEntry[]): SitemapEntry[][] {
  if (entries.length === 0) return [[]];

  const chunks: SitemapEntry[][] = [];
  let currentChunk: SitemapEntry[] = [];
  let currentBytes = 256; // Overhead for XML header + root tags

  for (const entry of entries) {
    const nodeBytes = Buffer.byteLength(serializeUrlNode(entry), 'utf8') + 1;
    const wouldExceedCount = currentChunk.length >= SITEMAP_MAX_URLS;
    const wouldExceedSize = currentChunk.length > 0 && currentBytes + nodeBytes > SITEMAP_MAX_BYTES;

    if (wouldExceedCount || wouldExceedSize) {
      chunks.push(currentChunk);
      currentChunk = [];
      currentBytes = 256;
    }

    currentChunk.push(entry);
    currentBytes += nodeBytes;
  }

  if (currentChunk.length > 0) {
    chunks.push(currentChunk);
  }

  return chunks;
}
