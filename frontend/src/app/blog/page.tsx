import type { Metadata } from 'next';
import Header from './components/Header';
import Footer from './components/Footer';
import BlogLanding from './components/BlogLanding';
import {
  fetchPaginatedArticles,
  fetchFeaturedArticle,
  fetchPublishedCategories,
} from './data/articles';
import { getProductionSiteUrl } from '@/lib/sitemap/config';

export const revalidate = 60;

const siteUrl = getProductionSiteUrl();

export const metadata: Metadata = {
  title: 'The Cinematic Journal — Director of Photography',
  description:
    'Essays, field notes, and visual case studies on film lighting architecture, camera movement psychology, cinema optics, and visual storytelling by cinematographer Anup Rawat.',
  keywords: [
    'cinematography blog',
    'film lighting techniques',
    'director of photography notes',
    'camera movement',
    'cinema lenses',
    'anamorphic optics',
    'exposure latitude',
    'visual storytelling',
    'Anup Rawat cinematographer',
  ],
  alternates: {
    canonical: `${siteUrl}/blog`,
  },
  robots: {
    index: true,
    follow: true,
    'max-image-preview': 'large',
    'max-snippet': -1,
  },
  openGraph: {
    title: 'The Cinematic Journal — Anup Rawat | Director of Photography',
    description:
      'Essays, field notes, and visual case studies on film lighting architecture, camera movement psychology, cinema optics, and visual storytelling by cinematographer Anup Rawat.',
    url: `${siteUrl}/blog`,
    siteName: 'Anup Rawat — Cinematographer & Visual Storyteller',
    type: 'website',
    images: [
      {
        url: `${siteUrl}/images/ar-logo.webp`,
        width: 1024,
        height: 682,
        alt: 'Anup Rawat — Cinematographer & Visual Storyteller',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'The Cinematic Journal — Anup Rawat',
    description:
      'Essays on cinematography, visual grammar, light architecture, and camera choreography by Anup Rawat.',
    images: [`${siteUrl}/images/ar-logo.webp`],
    creator: '@anuprawat',
  },
};

export default async function BlogPage() {
  const [{ articles: dynamicArticles, pagination }, featuredArticle, categoriesData] =
    await Promise.all([
      fetchPaginatedArticles({ page: 1, limit: 12 }),
      fetchFeaturedArticle(),
      fetchPublishedCategories(),
    ]);
  const activeCategories =
    categoriesData.length > 0
      ? categoriesData.map((c) => c.name)
      : Array.from(new Set(dynamicArticles.map((article) => article.category).filter(Boolean)));

  // Structured Data Schema for Blog Catalog & Breadcrumbs (JSON-LD)
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Blog',
        '@id': `${siteUrl}/blog#journal`,
        name: 'The Cinematic Journal — Anup Rawat',
        description:
          'Essays, field notes, and visual case studies on cinematography, film lighting ratios, optics, and camera movement.',
        url: `${siteUrl}/blog`,
        inLanguage: 'en-US',
        publisher: {
          '@type': 'Person',
          name: 'Anup Rawat',
          jobTitle: 'Director of Photography & Visual Storyteller',
          url: `${siteUrl}/#about`,
        },
        blogPost: dynamicArticles.map((article) => {
          const rawImg = article.featuredImage || '/images/ar-logo.webp';
          const imgUrl = rawImg.startsWith('http')
            ? rawImg
            : `${siteUrl}${rawImg.startsWith('/') ? '' : '/'}${rawImg}`;
          return {
            '@type': 'BlogPosting',
            headline: article.title,
            description: article.seoDescription || article.excerpt,
            url: `${siteUrl}/blog/${article.slug}`,
            image: [imgUrl],
            datePublished: article.publishedAt,
            dateModified: article.updatedAt || article.publishedAt,
            author: {
              '@type': 'Person',
              name: article.author?.name || 'Anup Rawat',
              url: `${siteUrl}/#about`,
            },
          };
        }),
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${siteUrl}/blog#breadcrumb`,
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
            name: 'The Cinematic Journal',
            item: `${siteUrl}/blog`,
          },
        ],
      },
    ],
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#E6DDD2] text-[#14100E] font-['DM_Sans'] selection:bg-[#012CEB] selection:text-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#012CEB] focus:text-white focus:text-xs focus:font-semibold"
      >
        Skip to main content
      </a>

      <Header currentPath="/blog" />

      <main id="main-content" className="flex-1">
        <BlogLanding
          initialArticles={dynamicArticles}
          initialPagination={pagination}
          initialFeatured={featuredArticle}
          initialCategories={categoriesData}
        />
      </main>

      <Footer categories={activeCategories} />
    </div>
  );
}
