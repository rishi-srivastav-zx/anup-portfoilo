import type { Metadata } from 'next';
import Link from 'next/link';
import { getProductionSiteUrl } from '@/lib/sitemap/config';
import { fetchPublishedBlogDirectory } from '@/lib/sitemap/fetchers';
import CinematicFooter from '@/components/legal/CinematicFooter';

export const revalidate = 3600;

const siteUrl = getProductionSiteUrl();

export const metadata: Metadata = {
  title: 'Site Map — All Pages & Journal Articles',
  description:
    'Complete directory of portfolio sections, pages, and published cinematography articles by Anup Rawat.',
  alternates: {
    canonical: `${siteUrl}/sitemap`,
  },
  robots: {
    index: true,
    follow: true,
  },
};

const CORE_LINKS = [
  { label: 'Home — Portfolio Overview', href: '/', path: '/' },
  { label: 'About — Origins & Philosophy', href: '/#about', path: '/#about' },
  { label: 'Visuals — Visual Sketchbook', href: '/#visuals', path: '/#visuals' },
  { label: 'Work — Featured Cinematography', href: '/#work', path: '/#work' },
  { label: 'Contact — Project Enquiries', href: '/#contact', path: '/#contact' },
  { label: 'The Cinematic Journal (All Blogs)', href: '/blog', path: '/blog' },
  { label: 'Privacy Policy', href: '/privacy-policy', path: '/privacy-policy' },
  { label: 'Terms & Conditions', href: '/terms-and-conditions', path: '/terms-and-conditions' },
];

const XML_SITEMAPS = [
  { label: 'Master Sitemap Index', href: '/sitemap.xml' },
  { label: 'Pages Sitemap', href: '/sitemap-pages.xml' },
  { label: 'Blogs Sitemap (All Blog URLs)', href: '/sitemap-blogs.xml' },
];

export default async function SitemapPage() {
  const blogs = await fetchPublishedBlogDirectory(siteUrl);

  return (
    <div className="min-h-screen flex flex-col bg-[#E6DDD2] text-[#14100E] selection:bg-[#14100E] selection:text-[#F4EDE4]">
      <header className="border-b border-[#14100E]/15 px-5 sm:px-8 lg:px-16 py-6">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
          <Link
            href="/"
            className="font-mono text-xs uppercase tracking-[0.22em] text-[#14100E] hover:text-[#012CEB] transition-colors"
          >
            ← Back to Portfolio
          </Link>
          <Link
            href="/blog"
            className="font-mono text-xs uppercase tracking-[0.2em] text-[#012CEB] hover:underline"
          >
            Cinematic Journal →
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-5 sm:px-8 lg:px-16 py-12 sm:py-16 space-y-14">
        <div className="space-y-3 border-b border-[#14100E]/15 pb-8">
          <span className="font-mono text-[11px] uppercase tracking-[0.26em] text-[#012CEB] font-semibold">
            SITE DIRECTORY
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#14100E]">
            Site Map
          </h1>
          <p className="text-sm sm:text-base text-[#6B625A] max-w-2xl">
            Every public page, portfolio section, and published cinematography article on{' '}
            <Link href="/" className="text-[#14100E] underline underline-offset-4 hover:text-[#012CEB]">
              anuprawatstudio.vercel.app
            </Link>
            .
          </p>
        </div>

        {/* Core Portfolio Pages */}
        <section aria-labelledby="sitemap-pages-heading" className="space-y-5">
          <h2
            id="sitemap-pages-heading"
            className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-[#14100E]"
          >
            01 — Portfolio &amp; Core Pages ({CORE_LINKS.length})
          </h2>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {CORE_LINKS.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="flex items-center justify-between gap-3 p-4 rounded-xl border border-[#14100E]/12 bg-[#FAF7F0]/60 hover:border-[#012CEB]/50 hover:bg-[#FAF7F0] transition-colors group"
                >
                  <span className="text-sm font-semibold text-[#14100E] group-hover:text-[#012CEB] transition-colors">
                    {item.label}
                  </span>
                  <span className="font-mono text-[11px] text-[#6B625A] shrink-0">
                    {item.path}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* Dedicated All Blogs Directory */}
        <section id="blogs" aria-labelledby="sitemap-blogs-heading" className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2
              id="sitemap-blogs-heading"
              className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-[#14100E]"
            >
              02 — All Journal Articles / Blogs ({blogs.length})
            </h2>
            <Link
              href="/blog"
              className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#012CEB] hover:underline"
            >
              Browse Journal →
            </Link>
          </div>

          {blogs.length > 0 ? (
            <ul className="divide-y divide-[#14100E]/10 border border-[#14100E]/12 rounded-xl bg-[#FAF7F0]/60 overflow-hidden">
              {blogs.map((blog) => {
                let blogHref = `/blog/${encodeURIComponent(blog.slug)}`;
                try {
                  blogHref = new URL(blog.url).pathname;
                } catch {
                  // fallback to encoded slug
                }
                return (
                <li key={blog.slug}>
                  <Link
                    href={blogHref}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3.5 hover:bg-[#FAF7F0] transition-colors group"
                  >
                    <div className="min-w-0">
                      <span className="text-sm font-semibold text-[#14100E] group-hover:text-[#012CEB] transition-colors block truncate">
                        {blog.title}
                      </span>
                      <span className="font-mono text-[11px] text-[#6B625A] block truncate">
                        {blogHref}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      {blog.category && (
                        <span className="font-mono text-[10px] uppercase tracking-wider px-2 py-0.5 rounded bg-[#E6DDD2] text-[#14100E]/80">
                          {blog.category}
                        </span>
                      )}
                      {blog.lastmod && (
                        <span className="font-mono text-[11px] text-[#6B625A]">
                          {blog.lastmod.slice(0, 10)}
                        </span>
                      )}
                    </div>
                  </Link>
                </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-sm text-[#6B625A]">
              Visit{' '}
              <Link href="/blog" className="text-[#012CEB] underline">
                /blog
              </Link>{' '}
              to view all published journal articles.
            </p>
          )}
        </section>

        {/* XML Sitemaps */}
        <section aria-labelledby="sitemap-xml-heading" className="space-y-4">
          <h2
            id="sitemap-xml-heading"
            className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-[#14100E]"
          >
            03 — XML Sitemaps
          </h2>
          <div className="flex flex-wrap gap-3">
            {XML_SITEMAPS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#14100E]/15 bg-[#FAF7F0]/60 hover:border-[#012CEB] text-xs font-mono text-[#14100E] hover:text-[#012CEB] transition-colors"
              >
                <span>{item.label}</span>
                <span className="text-[#6B625A]">({item.href})</span>
              </a>
            ))}
          </div>
        </section>
      </main>

      <CinematicFooter />
    </div>
  );
}
