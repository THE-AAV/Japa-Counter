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
  created_at timestamptz DEFAULT now()
);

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
