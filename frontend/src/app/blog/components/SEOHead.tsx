'use client';

import { BlogArticle } from '../data/articles';
import { getProductionSiteUrl } from '@/lib/sitemap/config';

interface BreadcrumbItem {
  name: string;
  path: string;
}

interface SEOHeadProps {
  title: string;
  description: string;
  keywords?: string | string[];
  canonicalPath?: string;
  canonicalUrl?: string;
  ogType?: 'website' | 'article';
  ogImage?: string;
  noindex?: boolean;
  article?: BlogArticle;
  breadcrumbs?: BreadcrumbItem[];
}

export function getConfiguredSiteOrigin(): string {
  return getProductionSiteUrl();
}

/**
 * Legacy client SEO wrapper retained as a no-op so App Router SSR metadata
 * and server-rendered JSON-LD remain the single source of truth.
 */
export default function SEOHead(_props: SEOHeadProps) {
  return null;
}
