import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import ArticleDetail from '../components/ArticleDetail';
import {
  BlogArticle,
  fetchDynamicArticles,
  fetchDynamicArticleBySlug,
} from '../data/articles';
import { getProductionSiteUrl } from '@/lib/sitemap/config';

function resolveSafeArticleCanonical(article: BlogArticle, siteUrl: string): string {
  const fallback = `${siteUrl}/blog/${article.slug}`;
  const candidate = (article.canonicalUrl || '').trim();
  if (!candidate) return fallback;
  try {
    const parsedCandidate = new URL(candidate, siteUrl);
    const parsedSite = new URL(siteUrl);
    if (
      parsedCandidate.origin === parsedSite.origin &&
      parsedCandidate.pathname.startsWith('/blog/') &&
      parsedCandidate.pathname !== '/blog/'
    ) {
      const normalizedPath = parsedCandidate.pathname.replace(/\/+$/, '');
      if (normalizedPath && normalizedPath !== '/blog') {
        return `${parsedSite.origin}${normalizedPath}`;
      }
    }
  } catch {
    // Fall back to canonical slug URL
  }
  return fallback;
}

function stripBrandSuffix(rawTitle: string): string {
  return rawTitle.replace(/\s*[|—–-]\s*Anup Rawat\s*$/i, '').trim() || rawTitle;
}

function computeArticleWordCount(article: BlogArticle): number | undefined {
  const parts: string[] = [];
  if (Array.isArray(article.introduction)) parts.push(...article.introduction);
  if (article.content) parts.push(article.content.replace(/<[^>]+>/g, ' '));
  if (Array.isArray(article.sections)) {
    for (const sec of article.sections) {
      if (sec.heading) parts.push(sec.heading);
      if (Array.isArray(sec.paragraphs)) parts.push(...sec.paragraphs);
      if (Array.isArray(sec.subSections)) {
        for (const sub of sec.subSections) {
          if (sub.title) parts.push(sub.title);
          if (Array.isArray(sub.paragraphs)) parts.push(...sub.paragraphs);
        }
      }
    }
  }
  const text = parts.join(' ').trim();
  if (!text) return undefined;
  const count = text.split(/\s+/).filter(Boolean).length;
  return count > 0 ? count : undefined;
}

// Request-scoped memoization: prevents duplicate fetch between generateMetadata and BlogPostPage
const getArticleBySlug = cache(async (slug: string) => {
  return fetchDynamicArticleBySlug(slug);
});

interface BlogPostPageProps {
  params: Promise<{ slug: string }>;
}

export const revalidate = 60;
export const dynamicParams = true;

export async function generateStaticParams() {
  const articles = await fetchDynamicArticles();
  return articles.map((article) => ({
    slug: article.slug,
  }));
}

export async function generateMetadata({
  params,
}: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const decodedSlug = decodeURIComponent(slug);
  const article = await getArticleBySlug(decodedSlug);

  const siteUrl = getProductionSiteUrl();

  if (!article) {
    return {
      title: '404 — Article Not Found | The Cinematic Journal',
      description: 'The requested cinematography article could not be found.',
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const title = stripBrandSuffix(article.seoTitle || article.title);
  const description = article.seoDescription || article.excerpt;
  const canonical = resolveSafeArticleCanonical(article, siteUrl);

  const rawImage = article.featuredImage || '/images/ar-logo.webp';
  const resolvedImageUrl = rawImage.startsWith('http')
    ? rawImage
    : `${siteUrl}${rawImage.startsWith('/') ? '' : '/'}${rawImage}`;

  const keywordsArray = article.seoKeywords
    ? article.seoKeywords.split(',').map((k) => k.trim()).filter(Boolean)
    : article.tags;

  return {
    title,
    description,
    keywords: keywordsArray,
    alternates: {
      canonical,
    },
    robots:
      article.status === 'published'
        ? {
            index: true,
            follow: true,
            'max-image-preview': 'large',
            'max-snippet': -1,
            'max-video-preview': -1,
          }
        : {
            index: false,
            follow: false,
          },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: 'Anup Rawat — Director of Photography & Visual Storyteller',
      type: 'article',
      publishedTime: article.publishedAt,
      modifiedTime: article.updatedAt || article.publishedAt,
      authors: [article.author?.name || 'Anup Rawat'],
      section: article.category,
      tags: article.tags,
      images: [
        {
          url: resolvedImageUrl,
          width: 1600,
          height: 900,
          alt: article.featuredImageAlt || article.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [resolvedImageUrl],
      creator: '@anuprawat',
    },
  };
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { slug } = await params;
  const decodedSlug = decodeURIComponent(slug);
  const article = await getArticleBySlug(decodedSlug);

  if (!article || article.status !== 'published') {
    notFound();
  }

  const siteUrl = getProductionSiteUrl();
  const canonical = resolveSafeArticleCanonical(article, siteUrl);
  const wordCount = computeArticleWordCount(article);

  const rawImage = article.featuredImage || '/images/ar-logo.webp';
  const fullImageUrl = rawImage.startsWith('http')
    ? rawImage
    : `${siteUrl}${rawImage.startsWith('/') ? '' : '/'}${rawImage}`;

  // Structured Data Schema for Google Search Rich Results (JSON-LD)
  const jsonLd = {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'BlogPosting',
            '@id': `${canonical}#article`,
            isPartOf: {
              '@type': 'Blog',
              '@id': `${siteUrl}/blog#journal`,
              name: 'The Cinematic Journal — Anup Rawat',
              publisher: {
                '@type': 'Person',
                name: 'Anup Rawat',
                url: `${siteUrl}/#about`,
              },
            },
            headline: article.title,
            description: article.seoDescription || article.excerpt,
            url: canonical,
            inLanguage: 'en-US',
            image: [fullImageUrl],
            datePublished: article.publishedAt,
            dateModified: article.updatedAt || article.publishedAt,
            articleSection: article.category,
            keywords: article.seoKeywords || article.tags.join(', '),
            ...(wordCount ? { wordCount } : {}),
            mainEntityOfPage: {
              '@type': 'WebPage',
              '@id': canonical,
            },
            author: {
              '@type': 'Person',
              name: article.author?.name || 'Anup Rawat',
              jobTitle: article.author?.role || 'Director of Photography',
              url: `${siteUrl}/#about`,
            },
            publisher: {
              '@type': 'Person',
              name: 'Anup Rawat',
              url: `${siteUrl}/#about`,
            },
          },
          {
            '@type': 'BreadcrumbList',
            '@id': `${canonical}#breadcrumb`,
            itemListElement: [
              {
                '@type': 'ListItem',
                position: 1,
                name: 'Home',
                item: `${siteUrl}/`,
              },
              {
                '@type': 'ListItem',
                position: 2,
                name: 'Journal',
                item: `${siteUrl}/blog`,
              },
              {
                '@type': 'ListItem',
                position: 3,
                name: article.category,
                item: `${siteUrl}/blog?category=${encodeURIComponent(article.category)}`,
              },
              {
                '@type': 'ListItem',
                position: 4,
                name: article.title,
                item: canonical,
              },
            ],
          },
        ],
      };

  return (
    <div className="min-h-screen flex flex-col bg-[#E6DDD2] text-[#14100E] font-['DM_Sans'] selection:bg-[#012CEB] selection:text-white">
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#012CEB] focus:text-white focus:text-xs focus:font-semibold"
      >
        Skip to main content
      </a>

      <Header currentPath={`/blog/${decodedSlug}`} />

      <main id="main-content" className="flex-1">
        <ArticleDetail
          slug={decodedSlug}
          initialArticle={article}
          initialRelatedArticles={article?.relatedArticles}
        />
      </main>

      <Footer
        categories={Array.from(
          new Set(
            [
              article.category,
              ...(article.relatedArticles?.map((rel) => rel.category) || []),
            ].filter(Boolean)
          )
        )}
      />
    </div>
  );
}

