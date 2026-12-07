import { API_BASE_URL } from '@/api/utils/baseUrl';
import { getProductionSiteUrl } from '@/lib/sitemap/config';

export type BlogCategory =
  | 'Cinematography'
  | 'Lighting & Exposure'
  | 'Camera & Lenses'
  | 'Visual Storytelling'
  | 'Behind the Scenes'
  | 'Filmmaking Techniques'
  | 'Gear & Workflow';

export interface ArticleTableData {
  caption: string;
  headers: string[];
  rows: string[][];
}

export interface ArticleSubSection {
  title: string;
  paragraphs: string[];
}

export interface ArticleSection {
  id: string;
  heading: string;
  paragraphs: string[];
  subSections?: ArticleSubSection[];
  pullQuote?: {
    text: string;
    context: string;
  };
  inlineImage?: {
    src: string;
    alt: string;
    caption: string;
  };
  table?: ArticleTableData;
  checklist?: string[];
}

export interface BlogArticle {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  category: BlogCategory;
  tags: string[];
  author: {
    name: string;
    role: string;
  };
  publishedAt: string;
  updatedAt?: string;
  readingTime: string;
  featuredImage: string;
  featuredImageAlt: string;
  featuredImageFileId?: string;
  galleryImages?: any[];
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string;
  canonicalUrl: string;
  status: 'published' | 'draft';
  isFeatured?: boolean;
  layoutVariant?: 'wide' | 'standard';
  technicalNote: string;
  introduction: string[];
  content?: string;
  sections: ArticleSection[];
  relatedArticles?: BlogArticle[];
  prev?: { title: string; slug: string; featuredImage?: string } | null;
  next?: { title: string; slug: string; featuredImage?: string } | null;
}

export const BLOG_CATEGORIES: BlogCategory[] = [
  'Cinematography',
  'Lighting & Exposure',
  'Camera & Lenses',
  'Visual Storytelling',
  'Behind the Scenes',
  'Filmmaking Techniques',
  'Gear & Workflow',
];

// Pure dynamic data model - no static mock articles
export const ARTICLES: BlogArticle[] = [];

export function getPublishedArticles(): BlogArticle[] {
  return ARTICLES.filter((article) => article.status === 'published');
}

export function getFeaturedArticle(): BlogArticle | undefined {
  const published = getPublishedArticles();
  return published.find((a) => a.isFeatured) || published[0];
}

export function getPublishedArticleBySlug(slug: string): BlogArticle | undefined {
  return ARTICLES.find((article) => article.slug === slug && article.status === 'published');
}

export function getRelatedArticles(
  currentArticle: BlogArticle,
  candidateList?: BlogArticle[],
  limit = 3
): BlogArticle[] {
  const pool = (candidateList && candidateList.length > 0 ? candidateList : getPublishedArticles())
    .filter((a) => a.slug !== currentArticle.slug);

  const scored = pool.map((candidate) => {
    let score = 0;
    if (candidate.category === currentArticle.category) score += 3;
    const sharedTags = (candidate.tags || []).filter((tag) => (currentArticle.tags || []).includes(tag));
    score += sharedTags.length * 2;
    return { candidate, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((item) => item.candidate);
}

export function normalizeApiBlog(raw: any): BlogArticle {
  const siteUrl = getProductionSiteUrl();

  const cleanSlug = raw.slug || '';
  const canonical =
    raw.canonicalUrl ||
    raw.canonical_url ||
    `${siteUrl}/blog/${cleanSlug}`;

  let introduction: string[] = [];
  if (Array.isArray(raw.introduction)) {
    introduction = raw.introduction;
  } else if (typeof raw.introduction === 'string') {
    try {
      const parsed = JSON.parse(raw.introduction);
      if (Array.isArray(parsed)) introduction = parsed;
      else if (parsed) introduction = [String(parsed)];
    } catch {
      if (raw.introduction.trim()) introduction = [raw.introduction];
    }
  }

  let sections: ArticleSection[] = [];
  if (Array.isArray(raw.sections)) {
    sections = raw.sections;
  } else if (typeof raw.sections === 'string') {
    try {
      const parsed = JSON.parse(raw.sections);
      if (Array.isArray(parsed)) sections = parsed;
    } catch {
      sections = [];
    }
  }

  let galleryImages: any[] = [];
  if (Array.isArray(raw.galleryImages)) {
    galleryImages = raw.galleryImages;
  } else if (Array.isArray(raw.gallery_images)) {
    galleryImages = raw.gallery_images;
  } else if (typeof raw.galleryImages === 'string') {
    try {
      const parsed = JSON.parse(raw.galleryImages);
      if (Array.isArray(parsed)) galleryImages = parsed;
    } catch {
      galleryImages = [];
    }
  } else if (typeof raw.gallery_images === 'string') {
    try {
      const parsed = JSON.parse(raw.gallery_images);
      if (Array.isArray(parsed)) galleryImages = parsed;
    } catch {
      galleryImages = [];
    }
  }

  return {
    id: String(raw.id || cleanSlug),
    title: raw.title || 'Untitled Article',
    slug: cleanSlug,
    excerpt: raw.excerpt || '',
    category: (raw.category as BlogCategory) || 'Cinematography',
    tags: Array.isArray(raw.tags) ? raw.tags : [],
    author:
      raw.author && typeof raw.author === 'object'
        ? {
            name: raw.author.name || 'Anup Rawat',
            role: raw.author.role || 'Cinematographer & Visual Storyteller',
          }
        : { name: 'Anup Rawat', role: 'Cinematographer & Visual Storyteller' },
    publishedAt:
      raw.publishedAt || raw.published_at || new Date().toISOString().split('T')[0],
    updatedAt: raw.updatedAt || raw.updated_at,
    readingTime: raw.readingTime || raw.reading_time || '4 min read',
    featuredImage:
      raw.featuredImage || raw.featured_image || '/images/hero-cinematic-set.svg',
    featuredImageAlt:
      raw.featuredImageAlt ||
      raw.featured_image_alt ||
      raw.title ||
      'Article feature image',
    featuredImageFileId: raw.featuredImageFileId || raw.featured_image_file_id,
    galleryImages,
    seoTitle: raw.seoTitle || raw.seo_title || `${raw.title} | Anup Rawat`,
    seoDescription: raw.seoDescription || raw.seo_description || raw.excerpt || '',
    seoKeywords:
      raw.seoKeywords ||
      raw.seo_keywords ||
      (Array.isArray(raw.tags) ? raw.tags.join(', ') : ''),
    canonicalUrl: canonical,
    status: (raw.status as 'published' | 'draft') || 'published',
    isFeatured: Boolean(raw.isFeatured || raw.is_featured),
    layoutVariant:
      (raw.layoutVariant || raw.layout_variant) === 'standard' ? 'standard' : 'wide',
    technicalNote: raw.technicalNote || raw.technical_note || '',
    introduction,
    content: raw.content || undefined,
    sections,
  };
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface PaginatedArticlesResult {
  articles: BlogArticle[];
  pagination: PaginationMeta;
}

export interface CategoryCount {
  name: string;
  count: number;
}

export async function fetchDynamicArticleBySlug(slug: string): Promise<BlogArticle | null> {
  const cleanSlug = decodeURIComponent(slug).trim();

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    const res = await fetch(`${API_BASE_URL}/blogs/${encodeURIComponent(cleanSlug)}`, {
      signal: controller.signal,
      next: { revalidate: 60, tags: ['blogs', `blog:${cleanSlug}`] },
      headers: {
        Accept: 'application/json',
      },
    });
    clearTimeout(timeout);

    if (res.ok) {
      const json = await res.json();
      if (json && json.success && json.data) {
        const article = normalizeApiBlog(json.data);
        if (Array.isArray(json.related)) {
          article.relatedArticles = json.related.map(normalizeApiBlog);
        }
        if (json.prev) {
          article.prev = json.prev;
        }
        if (json.next) {
          article.next = json.next;
        }
        return article;
      }
    }
  } catch {
    // Backend offline or error
  }

  return null;
}

/**
 * Fetches a single paginated slice of published blog articles (server-driven pagination).
 */
export async function fetchPaginatedArticles({
  page = 1,
  limit = 12,
  category,
  search,
}: {
  page?: number;
  limit?: number;
  category?: string;
  search?: string;
} = {}): Promise<PaginatedArticlesResult> {
  const safeLimit = Math.min(Math.max(1, limit), 100);
  const safePage = Math.max(1, page);
  const fallback: PaginatedArticlesResult = {
    articles: [],
    pagination: {
      total: 0,
      page: safePage,
      limit: safeLimit,
      totalPages: 0,
      hasNext: false,
      hasPrev: false,
    },
  };

  try {
    const params = new URLSearchParams({
      page: String(safePage),
      limit: String(safeLimit),
      status: 'published',
    });
    if (category && category !== 'All') {
      params.set('category', category);
    }
    if (search && search.trim()) {
      params.set('search', search.trim());
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    const res = await fetch(`${API_BASE_URL}/blogs?${params.toString()}`, {
      signal: controller.signal,
      next: { revalidate: 60, tags: ['blogs'] },
      headers: {
        Accept: 'application/json',
      },
    });
    clearTimeout(timeout);

    if (!res.ok) return fallback;
    const json = await res.json();
    if (!json || !json.success || !Array.isArray(json.data)) {
      return fallback;
    }

    return {
      articles: json.data.map(normalizeApiBlog),
      pagination: json.pagination || {
        total: json.data.length,
        page: safePage,
        limit: safeLimit,
        totalPages: 1,
        hasNext: false,
        hasPrev: safePage > 1,
      },
    };
  } catch {
    return fallback;
  }
}

export async function fetchFeaturedArticle(): Promise<BlogArticle | null> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(`${API_BASE_URL}/blogs/featured`, {
      signal: controller.signal,
      next: { revalidate: 60, tags: ['blogs'] },
      headers: { Accept: 'application/json' },
    });
    clearTimeout(timeout);

    if (!res.ok) return null;
    const json = await res.json();
    const raw = json?.featured || (Array.isArray(json?.data) ? json.data[0] : null);
    return raw ? normalizeApiBlog(raw) : null;
  } catch {
    return null;
  }
}

export async function fetchPublishedCategories(): Promise<CategoryCount[]> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(`${API_BASE_URL}/blogs/categories`, {
      signal: controller.signal,
      next: { revalidate: 120, tags: ['blogs'] },
      headers: { Accept: 'application/json' },
    });
    clearTimeout(timeout);

    if (!res.ok) return [];
    const json = await res.json();
    if (!json?.success || !Array.isArray(json.data)) return [];
    return json.data.map((c: { category?: string; count?: number }) => ({
      name: String(c.category || ''),
      count: Number(c.count || 0),
    })).filter((c: CategoryCount) => Boolean(c.name));
  } catch {
    return [];
  }
}

/**
 * Fetches published blog articles for a single page (no sequential full-catalog loop).
 * Sitemap uses its own dedicated fetchAllPublishedBlogEntries() in src/lib/sitemap/fetchers.ts.
 */
export async function fetchDynamicArticles(limit = 12): Promise<BlogArticle[]> {
  const { articles } = await fetchPaginatedArticles({ page: 1, limit });
  return articles;
}
