-- Neon PostgreSQL schema for Sadhana Japa Counter

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS profiles (
  firebase_uid text PRIMARY KEY,
  sadhaka_id text UNIQUE NOT NULL,
  full_name text,
  gender text CHECK (gender IN ('Male', 'Female', 'Other')),
  avatar_id text DEFAULT 'shiva',
  preferred_language text DEFAULT 'en',
  current_streak int4 DEFAULT 0,
  last_japa_date date,
  total_punya_points int8 DEFAULT 0,
  deletion_pending boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS deletion_pending boolean NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS japa_sessions (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id text NOT NULL REFERENCES profiles(firebase_uid) ON DELETE CASCADE,
  mantra_name text NOT NULL,
  mode text NOT NULL CHECK (mode IN ('mala_108', 'unlimited')),
  chants_count int4 NOT NULL CHECK (chants_count > 0 AND chants_count <= 10800),
  malas_completed int4 DEFAULT 0,
  points_earned int4 NOT NULL,
  started_at timestamptz NOT NULL,
  ended_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_japa_sessions_user_ended
  ON japa_sessions (user_id, ended_at DESC);

CREATE TABLE IF NOT EXISTS punya_transactions (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id text NOT NULL REFERENCES profiles(firebase_uid) ON DELETE CASCADE,
  transaction_type text NOT NULL CHECK (transaction_type IN ('credit', 'debit')),
  points int4 NOT NULL CHECK (points > 0),
  description text NOT NULL,
  session_id uuid REFERENCES japa_sessions(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_punya_transactions_session_type
  ON punya_transactions (session_id, transaction_type)
  WHERE session_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_punya_transactions_user_created
  ON punya_transactions (user_id, created_at DESC);

-- Recalculate historical point credits as one point per 108 chants across both modes.
WITH cumulative_chants AS (
  SELECT
    id,
    user_id,
    chants_count,
    SUM(chants_count) OVER (
      PARTITION BY user_id
      ORDER BY ended_at, id
      ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
    ) AS chants_so_far
  FROM japa_sessions
)
UPDATE japa_sessions AS session
SET points_earned = (
  FLOOR(cumulative_chants.chants_so_far::numeric / 108)
  - FLOOR((cumulative_chants.chants_so_far - cumulative_chants.chants_count)::numeric / 108)
)::int
FROM cumulative_chants
WHERE session.id = cumulative_chants.id;

INSERT INTO punya_transactions (
  user_id,
  transaction_type,
  points,
  description,
  session_id,
  created_at
)
SELECT
  user_id,
  'credit',
  points_earned,
  CASE WHEN mode = 'mala_108' THEN 'Mala Japa' ELSE 'Nirantar Japa' END,
  id,
  ended_at
FROM japa_sessions
WHERE points_earned > 0
ON CONFLICT (session_id, transaction_type) WHERE session_id IS NOT NULL
DO UPDATE SET
  points = EXCLUDED.points,
  description = EXCLUDED.description,
  created_at = EXCLUDED.created_at;

UPDATE profiles AS profile
SET total_punya_points = COALESCE((
  SELECT FLOOR(SUM(chants_count)::numeric / 108)::bigint
  FROM japa_sessions
  WHERE user_id = profile.firebase_uid
), 0);
