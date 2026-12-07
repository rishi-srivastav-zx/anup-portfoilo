-- Migration: 021_optimize_blog_indexes.sql
-- Description: Add missing partial/expression/composite indexes for blog listing sort, category filter, and queue anti-join

-- 1. Partial expression index matching ORDER BY COALESCE(published_at, created_at) DESC, created_at DESC for published blogs
CREATE INDEX IF NOT EXISTS idx_blogs_pub_sort
ON blogs (COALESCE(published_at, created_at) DESC, created_at DESC)
WHERE status = 'published';

-- 2. Partial composite index for published category filtering and category counts
CREATE INDEX IF NOT EXISTS idx_blogs_published_category
ON blogs (category, published_at DESC)
WHERE status = 'published';

-- 3. Partial index for the NOT EXISTS queue anti-join in public blog listing
CREATE INDEX IF NOT EXISTS idx_blog_queue_active_filter
ON blog_publish_queue (blog_id)
WHERE status IN ('pending', 'processing', 'failed');
