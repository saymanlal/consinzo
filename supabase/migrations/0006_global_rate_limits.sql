-- Migration 0006: Shared atomic rate-limit buckets for serverless instances
-- Backward-compatible additive migration.

CREATE TABLE IF NOT EXISTS public.rate_limit_buckets (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 0,
  reset_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_rate_limit_buckets_reset_at
  ON public.rate_limit_buckets (reset_at);

ALTER TABLE public.rate_limit_buckets ENABLE ROW LEVEL SECURITY;

-- Atomic fixed-window counter. Safe against concurrent serverless requests.
-- Returns allowed=true when count <= p_limit, allowed=false when exceeded.
CREATE OR REPLACE FUNCTION public.consume_rate_limit(
  p_key TEXT,
  p_limit INTEGER,
  p_window_ms BIGINT
)
RETURNS TABLE (
  allowed BOOLEAN,
  remaining INTEGER,
  reset_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now TIMESTAMPTZ := NOW();
  v_next_reset TIMESTAMPTZ := v_now + (p_window_ms || ' milliseconds')::INTERVAL;
  v_count INTEGER;
  v_reset TIMESTAMPTZ;
BEGIN
  IF p_limit <= 0 OR p_window_ms <= 0 THEN
    RETURN QUERY SELECT FALSE, 0, v_now;
    RETURN;
  END IF;

  INSERT INTO public.rate_limit_buckets (key, count, reset_at, updated_at)
  VALUES (p_key, 1, v_next_reset, v_now)
  ON CONFLICT (key) DO UPDATE SET
    count = CASE
      WHEN rate_limit_buckets.reset_at <= v_now THEN 1
      ELSE LEAST(rate_limit_buckets.count + 1, p_limit + 1)
    END,
    reset_at = CASE
      WHEN rate_limit_buckets.reset_at <= v_now THEN v_next_reset
      ELSE rate_limit_buckets.reset_at
    END,
    updated_at = v_now
  RETURNING rate_limit_buckets.count, rate_limit_buckets.reset_at
  INTO v_count, v_reset;

  IF v_count > p_limit THEN
    RETURN QUERY SELECT FALSE, 0, v_reset;
  ELSE
    RETURN QUERY SELECT TRUE, GREATEST(0, p_limit - v_count), v_reset;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.consume_rate_limit(TEXT, INTEGER, BIGINT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.consume_rate_limit(TEXT, INTEGER, BIGINT) TO service_role;
