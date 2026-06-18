-- Run AFTER `prisma migrate deploy`.
-- CHECK constraints + pg_trgm search indexes that Prisma cannot express declaratively.
-- Idempotent: safe to re-run.

-- ---- CHECK constraints ----
ALTER TABLE reviews
  DROP CONSTRAINT IF EXISTS reviews_rating_range,
  ADD CONSTRAINT reviews_rating_range CHECK (rating BETWEEN 1 AND 5);

ALTER TABLE reviews
  DROP CONSTRAINT IF EXISTS reviews_author_not_organizer,
  ADD CONSTRAINT reviews_author_not_organizer CHECK (author_id <> organizer_id);

ALTER TABLE events
  DROP CONSTRAINT IF EXISTS events_max_participants_positive,
  ADD CONSTRAINT events_max_participants_positive
  CHECK (max_participants IS NULL OR max_participants > 0);

ALTER TABLE events
  DROP CONSTRAINT IF EXISTS events_end_after_start,
  ADD CONSTRAINT events_end_after_start
  CHECK (ends_at IS NULL OR ends_at > starts_at);

ALTER TABLE user_blocks
  DROP CONSTRAINT IF EXISTS user_blocks_not_self,
  ADD CONSTRAINT user_blocks_not_self CHECK (blocker_id <> blocked_id);

-- ---- Full-text / fuzzy search (pg_trgm) ----
CREATE INDEX IF NOT EXISTS events_title_trgm ON events USING gin (title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS events_description_trgm ON events USING gin (description gin_trgm_ops);
CREATE INDEX IF NOT EXISTS cities_name_trgm ON cities USING gin (name gin_trgm_ops);
