-- Fekra 0008: Unique per-viewer gift view deduplication
-- Prevents the same recipient refreshing or reopening a gift from inflating view_count.

CREATE TABLE IF NOT EXISTS public.gift_views (
  id bigserial PRIMARY KEY,
  gift_id uuid NOT NULL REFERENCES public.gifts(id) ON DELETE CASCADE,
  viewer_hash text NOT NULL,
  first_viewed_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT gift_views_gift_viewer_unique UNIQUE (gift_id, viewer_hash)
);

CREATE INDEX IF NOT EXISTS idx_gift_views_gift ON public.gift_views(gift_id);

ALTER TABLE public.gift_views ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'fekra_app') THEN
    GRANT SELECT, INSERT, DELETE ON TABLE public.gift_views TO fekra_app;
    GRANT USAGE, SELECT ON SEQUENCE public.gift_views_id_seq TO fekra_app;
  END IF;
END
$$;
