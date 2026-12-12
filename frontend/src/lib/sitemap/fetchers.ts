import { API_BASE_URL } from '@/api/utils/baseUrl';
import { SitemapEntry, getStaticSitemapEntries, isExcludedPath } from './config';
import { deduplicateEntries, formatW3cDate } from './xml';

const PAGE_SIZE = 100; // Matches backend blog.controller.js max limit
const FETCH_TIMEOUT_MS = 10000;

interface RawBlogRecord {
  slug?: string;
  title?: string;
  category?: string;
  status?: string;
  canonicalUrl?: string;
  canonical_url?: string;
  updatedAt?: string;
  updated_at?: string;
  publishedAt?: string;
  published_at?: string;
  deletedAt?: string | null;
  deleted_at?: string | null;
  isDeleted?: boolean;
  is_deleted?: boolean;
  isFeatured?: boolean;
  is_featured?: boolean;
}

export interface BlogDirectoryItem {
  slug: string;
  title: string;
  category?: string;
  url: string;
  lastmod?: string;
}

interface BlogListResponse {
  success?: boolean;
  data?: RawBlogRecord[];
  pagination?: {
    total?: number;
    page?: number;
    limit?: number;
    totalPages?: number;
    hasNext?: boolean;
  };
}

async function fetchBlogPage(page: number): Promise<BlogListResponse | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const res = await fetch(
      `${API_BASE_URL}/blogs?page=${page}&limit=${PAGE_SIZE}&status=published`,
      {
        signal: controller.signal,
        next: { revalidate: 3600 },
        headers: {
          Accept: 'application/json',
        },
      }
    );

    if (!res.ok) return null;
    const json = (await res.json()) as BlogListResponse;
    return json?.success ? json : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Resolves a safe, production-domain canonical URL for a published blog article.
 * Rejects off-domain, localhost, or excluded paths.
 */
function resolveBlogCanonicalUrl(raw: RawBlogRecord, siteUrl: string): string | null {
  const rawSlug = typeof raw.slug === 'string' ? raw.slug.trim() : '';
  if (!rawSlug) return null;

  const encodedSlug = rawSlug
    .split('/')
    .filter(Boolean)
    .map((segment) => encodeURIComponent(decodeURIComponent(segment)))
    .join('/');

  if (!encodedSlug) return null;

  const fallbackUrl = `${siteUrl}/blog/${encodedSlug}`;
  const candidate = (raw.canonicalUrl || raw.canonical_url || '').trim();
  if (!candidate) return fallbackUrl;

  try {
    const parsedCandidate = new URL(candidate, siteUrl);
    const parsedSite = new URL(siteUrl);

    if (parsedCandidate.origin !== parsedSite.origin) {
      return fallbackUrl;
    }
    if (isExcludedPath(parsedCandidate.pathname)) {
      return null;
    }
    const normalizedPath = parsedCandidate.pathname.replace(/\/+$/, '') || '/';
    return `${parsedSite.origin}${normalizedPath}`;
  } catch {
    return fallbackUrl;
  }
}

/**
 * Fetches all published blog records from the backend API across all pages.
 */
async function fetchAllPublishedBlogRecords(): Promise<RawBlogRecord[]> {
  const firstPage = await fetchBlogPage(1);
  if (!firstPage || !Array.isArray(firstPage.data)) {
    return [];
  }

  const allRecords: RawBlogRecord[] = [...firstPage.data];
  const totalPages = Math.max(1, firstPage.pagination?.totalPages ?? 1);

  // Fetch remaining pages in bounded parallel batches if > 100 articles
  const BATCH_SIZE = 5;
  for (let start = 2; start <= totalPages; start += BATCH_SIZE) {
    const end = Math.min(totalPages, start + BATCH_SIZE - 1);
    const batch = Array.from({ length: end - start + 1 }, (_, i) => fetchBlogPage(start + i));
    const results = await Promise.all(batch);
    for (const pageData of results) {
      if (pageData && Array.isArray(pageData.data)) {
        allRecords.push(...pageData.data);
      }
    }
  }

  return allRecords;
}

/**
 * Fetches all published blog entries from the backend API across all pages.
 */
export async function fetchAllPublishedBlogEntries(siteUrl: string): Promise<SitemapEntry[]> {
  const allRecords = await fetchAllPublishedBlogRecords();

  const entries: SitemapEntry[] = [];
  for (const record of allRecords) {
    if (record.deletedAt || record.deleted_at || record.isDeleted || record.is_deleted) continue;
    if (record.status && record.status.toLowerCase() !== 'published') continue;

    const loc = resolveBlogCanonicalUrl(record, siteUrl);
    if (!loc) continue;

    const lastmod = formatW3cDate(
      record.updatedAt || record.updated_at || record.publishedAt || record.published_at
    );

    entries.push({
      loc,
      ...(lastmod ? { lastmod } : {}),
    });
  }

  return deduplicateEntries(entries);
}

/**
 * Fetches published blog directory items (slug, title, category, url, lastmod) for HTML sitemap & internal linking.
 */
export async function fetchPublishedBlogDirectory(siteUrl: string): Promise<BlogDirectoryItem[]> {
  const allRecords = await fetchAllPublishedBlogRecords();
  const seen = new Set<string>();
  const items: BlogDirectoryItem[] = [];

  for (const record of allRecords) {
    if (record.deletedAt || record.deleted_at || record.isDeleted || record.is_deleted) continue;
    if (record.status && record.status.toLowerCase() !== 'published') continue;
    const rawSlug = typeof record.slug === 'string' ? record.slug.trim() : '';
    if (!rawSlug) continue;

    const loc = resolveBlogCanonicalUrl(record, siteUrl);
    if (!loc || seen.has(loc)) continue;
    seen.add(loc);

    const lastmod = formatW3cDate(
      record.updatedAt || record.updated_at || record.publishedAt || record.published_at
    );

    items.push({
      slug: rawSlug,
      title: (record.title || rawSlug).trim(),
      ...(record.category ? { category: record.category.trim() } : {}),
      url: loc,
      ...(lastmod ? { lastmod } : {}),
    });
  }

  return items;
}

/**
 * Collects, validates, and deduplicates all public indexable URLs for the sitemap.
 */
export async function getAllSitemapEntries(siteUrl: string): Promise<SitemapEntry[]> {
  const staticEntries = getStaticSitemapEntries(siteUrl);
  const blogEntries = await fetchAllPublishedBlogEntries(siteUrl);

  // Update /blog lastmod to match the most recently updated published article if available
  const latestBlogMod = blogEntries
    .map((b) => b.lastmod)
    .filter((d): d is string => Boolean(d))
    .sort()
    .at(-1);

  const enrichedStatic = staticEntries.map((entry) =>
    (entry.loc === `${siteUrl}/blog` || entry.loc === `${siteUrl}/`) && latestBlogMod
      ? { ...entry, lastmod: latestBlogMod }
      : entry
  );

  return deduplicateEntries([...enrichedStatic, ...blogEntries]);
}
