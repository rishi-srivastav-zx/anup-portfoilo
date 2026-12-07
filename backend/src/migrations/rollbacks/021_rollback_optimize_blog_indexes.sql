-- Rollback: 021_rollback_optimize_blog_indexes.sql
DROP INDEX IF EXISTS idx_blogs_pub_sort;
DROP INDEX IF EXISTS idx_blogs_published_category;
DROP INDEX IF EXISTS idx_blog_queue_active_filter;
