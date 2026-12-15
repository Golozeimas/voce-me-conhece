CREATE TABLE IF NOT EXISTS public.quiz_rooms (
  id uuid PRIMARY KEY,
  host_hash text NOT NULL,
  invite_hash text,
  guest_hash text,
  revision integer NOT NULL DEFAULT 0,
  sealed text NOT NULL CHECK(length(sealed) < 90000),
  creator_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT now() + interval '48 hours',
  CHECK ((invite_hash IS NULL) <> (guest_hash IS NULL))
);
CREATE INDEX IF NOT EXISTS quiz_rooms_expiration ON public.quiz_rooms(expires_at);
CREATE INDEX IF NOT EXISTS quiz_rooms_creation ON public.quiz_rooms(creator_hash, created_at);
