<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet
  version="1.0"
  xmlns:xsl="http://www.w3.org/1999/XSL/Transform"
  xmlns:sitemap="http://www.sitemaps.org/schemas/sitemap/0.9"
  exclude-result-prefixes="sitemap"
>
  <xsl:output method="html" version="1.0" encoding="UTF-8" indent="yes" />

  <xsl:template match="/">
    <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>XML Sitemap — Anup Rawat | Cinematographer &amp; Director of Photography</title>
        <style>
          :root {
            --bg: #ffffff;
            --surface: #f8fafc;
            --surface-hover: #f1f6ff;
            --border: #e2e8f0;
            --text: #0f172a;
            --muted: #64748b;
            --accent: #012ceb;
            --accent-soft: rgba(1, 44, 235, 0.08);
            --accent-border: rgba(1, 44, 235, 0.22);
          }

          * {
            box-sizing: border-box;
          }

          body {
            margin: 0;
            padding: 0;
            background-color: var(--bg);
            color: var(--text);
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, Helvetica, Arial, sans-serif;
            line-height: 1.55;
            -webkit-font-smoothing: antialiased;
          }

          .top-accent {
            height: 4px;
            background: linear-gradient(90deg, #012ceb 0%, #3b82f6 100%);
          }

          .container {
            max-width: 1120px;
            margin: 0 auto;
            padding: 36px 20px 64px;
          }

          .header {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: space-between;
            gap: 20px;
            padding-bottom: 24px;
            border-bottom: 1px solid var(--border);
          }

          .brand {
            display: flex;
            align-items: center;
            gap: 14px;
          }

          .brand-logo {
            width: 44px;
            height: 44px;
            border-radius: 10px;
            object-fit: contain;
            background: #051024;
            padding: 6px;
            border: 1px solid var(--border);
          }

          .brand-title {
            margin: 0;
            font-size: 20px;
            font-weight: 700;
            letter-spacing: -0.02em;
            color: var(--text);
          }

          .brand-subtitle {
            margin: 2px 0 0;
            font-size: 13px;
            color: var(--muted);
          }

          .stats-pill {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            padding: 8px 14px;
            border-radius: 999px;
            background: var(--accent-soft);
            border: 1px solid var(--accent-border);
            color: var(--accent);
            font-size: 13px;
            font-weight: 600;
          }

          .stats-dot {
            width: 8px;
            height: 8px;
            border-radius: 50%;
            background: var(--accent);
          }

          .intro {
            margin: 20px 0 24px;
            padding: 14px 18px;
            background: var(--surface);
            border: 1px solid var(--border);
            border-left: 3px solid var(--accent);
            border-radius: 8px;
            font-size: 13.5px;
            color: var(--muted);
          }

          .intro strong {
            color: var(--text);
          }

          .intro a {
            color: var(--accent);
            text-decoration: none;
            font-weight: 500;
          }

          .intro a:hover {
            text-decoration: underline;
          }

          .table-card {
            background: var(--bg);
            border: 1px solid var(--border);
            border-radius: 12px;
            overflow: hidden;
            box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
          }

          .table-scroll {
            overflow-x: auto;
          }

          table {
            width: 100%;
            border-collapse: collapse;
            text-align: left;
            font-size: 13.5px;
          }

          thead th {
            background: var(--surface);
            color: var(--muted);
            font-size: 11.5px;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.05em;
            padding: 12px 16px;
            border-bottom: 1px solid var(--border);
            white-space: nowrap;
          }

          tbody tr {
            border-bottom: 1px solid var(--border);
            transition: background-color 0.14s ease;
          }

          tbody tr:last-child {
            border-bottom: none;
          }

          tbody tr:hover {
            background-color: var(--surface-hover);
          }

          td {
            padding: 13px 16px;
            vertical-align: middle;
          }

          .col-index {
            width: 48px;
            color: var(--muted);
            font-variant-numeric: tabular-nums;
            font-size: 12px;
          }

          .url-link {
            color: var(--text);
            text-decoration: none;
            font-weight: 500;
            word-break: break-all;
            transition: color 0.14s ease;
          }

          tbody tr:hover .url-link {
            color: var(--accent);
          }

          .url-link:hover {
            text-decoration: underline;
          }

          .badge {
            display: inline-block;
            padding: 2px 9px;
            border-radius: 999px;
            font-size: 12px;
            font-weight: 500;
            background: var(--surface);
            border: 1px solid var(--border);
            color: var(--text);
            white-space: nowrap;
          }

          .badge-priority {
            background: var(--accent-soft);
            border-color: var(--accent-border);
            color: var(--accent);
            font-variant-numeric: tabular-nums;
          }

          .date-cell {
            color: var(--muted);
            font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
            font-size: 12.5px;
            white-space: nowrap;
          }

          .footer {
            margin-top: 24px;
            display: flex;
            flex-wrap: wrap;
            justify-content: space-between;
            gap: 12px;
            font-size: 12.5px;
            color: var(--muted);
          }

          @media (max-width: 640px) {
            .container {
              padding: 24px 14px 48px;
            }
            td, thead th {
              padding: 10px 12px;
            }
          }
        </style>
      </head>
      <body>
        <div class="top-accent" />
        <main class="container">
          <header class="header">
            <div class="brand">
              <img class="brand-logo" src="/images/ar-logo.webp" alt="Anup Rawat Logo" />
              <div>
                <h1 class="brand-title">Anup Rawat — XML Sitemap</h1>
                <p class="brand-subtitle">Cinematographer &amp; Director of Photography</p>
              </div>
            </div>

            <div class="stats-pill">
              <span class="stats-dot" />
              <xsl:choose>
                <xsl:when test="sitemap:sitemapindex">
                  <span><xsl:value-of select="count(sitemap:sitemapindex/sitemap:sitemap)" /> Child Sitemaps</span>
                </xsl:when>
                <xsl:otherwise>
                  <span><xsl:value-of select="count(sitemap:urlset/sitemap:url)" /> URLs in Sitemap</span>
                </xsl:otherwise>
              </xsl:choose>
            </div>
          </header>

          <section class="intro">
            <strong>Search Engine Sitemap:</strong> This is a live, standards-compliant XML sitemap following the
            <a href="https://www.sitemaps.org/protocol.html" target="_blank" rel="noopener noreferrer">sitemaps.org</a>
            protocol for Google Search Console and web crawlers. Styled with XSLT for human inspection.
          </section>

          <div class="table-card">
            <div class="table-scroll">
              <xsl:choose>
                <xsl:when test="sitemap:sitemapindex">
                  <table>
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Sitemap URL</th>
                        <th>Last Modified</th>
                      </tr>
                    </thead>
                    <tbody>
                      <xsl:for-each select="sitemap:sitemapindex/sitemap:sitemap">
                        <tr>
                          <td class="col-index"><xsl:value-of select="position()" /></td>
                          <td>
                            <a class="url-link" href="{sitemap:loc}">
                              <xsl:value-of select="sitemap:loc" />
                            </a>
                          </td>
                          <td class="date-cell">
                            <xsl:choose>
                              <xsl:when test="sitemap:lastmod">
                                <xsl:value-of select="substring(sitemap:lastmod, 1, 10)" />
                                <xsl:text> </xsl:text>
                                <xsl:value-of select="substring(sitemap:lastmod, 12, 8)" />
                                <xsl:text> UTC</xsl:text>
                              </xsl:when>
                              <xsl:otherwise>—</xsl:otherwise>
                            </xsl:choose>
                          </td>
                        </tr>
                      </xsl:for-each>
                    </tbody>
                  </table>
                </xsl:when>
                <xsl:otherwise>
                  <table>
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>URL</th>
                        <th>Priority</th>
                        <th>Change Freq</th>
                        <th>Last Modified</th>
                      </tr>
                    </thead>
                    <tbody>
                      <xsl:for-each select="sitemap:urlset/sitemap:url">
                        <tr>
                          <td class="col-index"><xsl:value-of select="position()" /></td>
                          <td>
                            <a class="url-link" href="{sitemap:loc}">
                              <xsl:value-of select="sitemap:loc" />
                            </a>
                          </td>
                          <td>
                            <xsl:choose>
                              <xsl:when test="sitemap:priority">
                                <span class="badge badge-priority"><xsl:value-of select="sitemap:priority" /></span>
                              </xsl:when>
                              <xsl:otherwise>—</xsl:otherwise>
                            </xsl:choose>
                          </td>
                          <td>
                            <xsl:choose>
                              <xsl:when test="sitemap:changefreq">
                                <span class="badge"><xsl:value-of select="sitemap:changefreq" /></span>
                              </xsl:when>
                              <xsl:otherwise>—</xsl:otherwise>
                            </xsl:choose>
                          </td>
                          <td class="date-cell">
                            <xsl:choose>
                              <xsl:when test="sitemap:lastmod">
                                <xsl:value-of select="substring(sitemap:lastmod, 1, 10)" />
                                <xsl:text> </xsl:text>
                                <xsl:value-of select="substring(sitemap:lastmod, 12, 8)" />
                                <xsl:text> UTC</xsl:text>
                              </xsl:when>
                              <xsl:otherwise>—</xsl:otherwise>
                            </xsl:choose>
                          </td>
                        </tr>
                      </xsl:for-each>
                    </tbody>
                  </table>
                </xsl:otherwise>
              </xsl:choose>
            </div>
          </div>

          <footer class="footer">
            <span>Generated dynamically from canonical routes &amp; published database records.</span>
            <span><a href="/" style="color: #012ceb; text-decoration: none; font-weight: 500;">← Back to Portfolio</a></span>
          </footer>
        </main>
      </body>
    </html>
  </xsl:template>
</xsl:stylesheet>
