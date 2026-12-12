import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const FRONTEND_ROOT = path.resolve(import.meta.dirname, '..');

test('Sitemap Audit Suite', async (t) => {
  await t.test('1. Sitemap config & robots.txt reference production URL and exclude private routes', () => {
    const configSrc = fs.readFileSync(path.join(FRONTEND_ROOT, 'src/lib/sitemap/config.ts'), 'utf8');
    const robotsSrc = fs.readFileSync(path.join(FRONTEND_ROOT, 'src/app/robots.ts'), 'utf8');

    assert.match(configSrc, /https:\/\/anuprawatstudio\.vercel\.app/);
    assert.match(configSrc, /'\/dashboard'/);
    assert.match(configSrc, /'\/api'/);
    assert.match(configSrc, /'\/login'/);
    assert.match(configSrc, /'\/login-page'/);
    assert.match(configSrc, /'\/hero-section'/);
    assert.match(configSrc, /`\$\{siteUrl\}\/sitemap`/);

    assert.match(robotsSrc, /sitemap:\s*`\$\{siteUrl\}\/sitemap\.xml`/);
  });

  await t.test('2. XML sitemaps set Content-Type application/xml and avoid duplicate /blog URL', () => {
    const indexRoute = fs.readFileSync(path.join(FRONTEND_ROOT, 'src/app/sitemap.xml/route.ts'), 'utf8');
    const pagesRoute = fs.readFileSync(path.join(FRONTEND_ROOT, 'src/app/sitemap-pages.xml/route.ts'), 'utf8');
    const blogsRoute = fs.readFileSync(path.join(FRONTEND_ROOT, 'src/app/sitemap-blogs.xml/route.ts'), 'utf8');

    for (const src of [indexRoute, pagesRoute, blogsRoute]) {
      assert.match(src, /'Content-Type':\s*'application\/xml; charset=utf-8'/);
      assert.match(src, /status:\s*200/);
    }

    assert.match(indexRoute, /sitemap-pages\.xml/);
    assert.match(indexRoute, /sitemap-blogs\.xml/);
    assert.match(indexRoute, /buildSitemapIndexXml/);

    assert.match(pagesRoute, /getStaticSitemapEntries/);
    assert.match(pagesRoute, /buildUrlsetXml/);

    // sitemap-blogs.xml should only emit blog post entries (not duplicate /blog from sitemap-pages.xml)
    assert.doesNotMatch(blogsRoute, /`\$\{siteUrl\}\/blog`/);
    assert.match(blogsRoute, /fetchAllPublishedBlogEntries/);
  });

  await t.test('3. Fetcher excludes draft/unpublished/deleted blogs and handles API failures gracefully', () => {
    const fetchersSrc = fs.readFileSync(path.join(FRONTEND_ROOT, 'src/lib/sitemap/fetchers.ts'), 'utf8');

    assert.match(fetchersSrc, /status=published/);
    assert.match(fetchersSrc, /record\.status\.toLowerCase\(\)\s*!==\s*'published'/);
    assert.match(fetchersSrc, /record\.deletedAt\s*\|\|\s*record\.deleted_at/);
    assert.match(fetchersSrc, /isDeleted/);
    assert.match(fetchersSrc, /deduplicateEntries/);
    assert.match(fetchersSrc, /catch\s*\{\s*return null;\s*\}/);
  });

  await t.test('4. Revalidate API purges /sitemap, /sitemap.xml, /sitemap-pages.xml, and /sitemap-blogs.xml', () => {
    const revalSrc = fs.readFileSync(path.join(FRONTEND_ROOT, 'src/app/api/revalidate/route.js'), 'utf8');

    assert.match(revalSrc, /revalidatePath\('\/sitemap'\)/);
    assert.match(revalSrc, /revalidatePath\('\/sitemap\.xml'\)/);
    assert.match(revalSrc, /revalidatePath\('\/sitemap-pages\.xml'\)/);
    assert.match(revalSrc, /revalidatePath\('\/sitemap-blogs\.xml'\)/);
  });

  await t.test('5. HTML sitemap and footers contain internal links to /sitemap, /sitemap#blogs, and /blog', () => {
    const htmlSitemap = fs.readFileSync(path.join(FRONTEND_ROOT, 'src/app/sitemap/page.tsx'), 'utf8');
    const cinematicFooter = fs.readFileSync(path.join(FRONTEND_ROOT, 'src/components/legal/CinematicFooter.tsx'), 'utf8');
    const blogFooter = fs.readFileSync(path.join(FRONTEND_ROOT, 'src/app/blog/components/Footer.tsx'), 'utf8');
    const xslExists = fs.existsSync(path.join(FRONTEND_ROOT, 'public/sitemap.xsl'));

    assert.equal(xslExists, true, 'public/sitemap.xsl must exist');
    assert.match(htmlSitemap, /fetchPublishedBlogDirectory/);
    assert.match(htmlSitemap, /id="blogs"/);
    assert.match(htmlSitemap, /\/sitemap\.xml/);
    assert.match(htmlSitemap, /\/sitemap-pages\.xml/);
    assert.match(htmlSitemap, /\/sitemap-blogs\.xml/);

    assert.match(cinematicFooter, /href="\/sitemap"/);
    assert.match(cinematicFooter, /href="\/sitemap#blogs"/);
    assert.match(cinematicFooter, /href="\/blog"/);

    assert.match(blogFooter, /href="\/sitemap"/);
    assert.match(blogFooter, /\/#visuals/);
  });
});
