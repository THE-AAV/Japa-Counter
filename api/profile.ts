import { randomInt } from 'crypto';
import {
  applyCors,
  parseJsonBody,
  verifyAuth,
  type ApiRequest,
  type ApiResponse,
} from './_lib/auth.js';
import { sql } from './_lib/db.js';

const VALID_GENDERS = new Set(['Male', 'Female', 'Other']);
const SADHAKA_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateSadhakaId(): string {
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += SADHAKA_CHARS[randomInt(0, SADHAKA_CHARS.length)];
  }
  return `#JAPA-${suffix}`;
}

async function getOrCreateProfile(uid: string, defaultName: string | null) {
  const existing = await sql`
    SELECT * FROM profiles WHERE firebase_uid = ${uid} LIMIT 1
  `;
  if (existing.length > 0) {
    return existing[0];
  }

  for (let attempt = 0; attempt < 5; attempt++) {
    const sadhakaId = generateSadhakaId();
    try {
      const inserted = await sql`
        INSERT INTO profiles (firebase_uid, sadhaka_id, full_name)
        VALUES (${uid}, ${sadhakaId}, ${defaultName})
        ON CONFLICT (firebase_uid) DO NOTHING
        RETURNING *
      `;
      if (inserted.length > 0) {
        return inserted[0];
      }

      const concurrent = await sql`
        SELECT * FROM profiles WHERE firebase_uid = ${uid} LIMIT 1
      `;
      if (concurrent.length > 0) {
        return concurrent[0];
      }
    } catch (err: unknown) {
      const pgErr = err as { code?: string };
      // Retry only on unique constraint violation for sadhaka_id
      if (pgErr?.code === '23505') {
        continue;
      }
      throw err;
    }
  }

  throw new Error('Failed to generate a unique Sadhaka ID.');
}

interface ProfileUpdatePayload {
  full_name?: unknown;
  gender?: unknown;
  avatar_id?: unknown;
  preferred_language?: unknown;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (applyCors(req, res)) return;

  const decoded = await verifyAuth(req, res);
  if (!decoded) return;

  try {
    if (req.method === 'GET') {
      const profile = await getOrCreateProfile(decoded.uid, decoded.name ?? null);
      res.status(200).json({ profile });
      return;
    }

    if (req.method === 'POST' || req.method === 'PATCH') {
      const body = parseJsonBody<ProfileUpdatePayload>(req);
      if (!body) {
        res.status(400).json({ error: 'Invalid JSON request body.' });
        return;
      }

      let fullName: string | null | undefined;
      if (body.full_name !== undefined) {
        if (body.full_name === null) {
          fullName = null;
        } else if (typeof body.full_name === 'string') {
          const trimmed = body.full_name.trim();
          if (trimmed.length > 100) {
            res.status(400).json({ error: 'full_name must be 100 characters or fewer.' });
            return;
          }
          fullName = trimmed || null;
        } else {
          res.status(400).json({ error: 'full_name must be a string.' });
          return;
        }
      }

      let gender: string | null | undefined;
      if (body.gender !== undefined) {
        if (body.gender === null) {
          gender = null;
        } else if (typeof body.gender === 'string' && VALID_GENDERS.has(body.gender)) {
          gender = body.gender;
        } else {
          res.status(400).json({ error: "gender must be 'Male', 'Female', or 'Other'." });
          return;
        }
      }

      let avatarId: string | undefined;
      if (body.avatar_id !== undefined) {
        if (typeof body.avatar_id !== 'string' || !body.avatar_id.trim() || body.avatar_id.trim().length > 50) {
          res.status(400).json({ error: 'avatar_id must be a non-empty string (max 50 chars).' });
          return;
        }
        avatarId = body.avatar_id.trim();
      }

      let preferredLanguage: string | undefined;
      if (body.preferred_language !== undefined) {
        if (
          typeof body.preferred_language !== 'string' ||
          !body.preferred_language.trim() ||
          body.preferred_language.trim().length > 16
        ) {
          res.status(400).json({ error: 'preferred_language must be a non-empty string (max 16 chars).' });
          return;
        }
        preferredLanguage = body.preferred_language.trim();
      }

      if (
        fullName === undefined &&
        gender === undefined &&
        avatarId === undefined &&
        preferredLanguage === undefined
      ) {
        res.status(400).json({ error: 'No updatable profile fields provided.' });
        return;
      }

      const current = await getOrCreateProfile(decoded.uid, decoded.name ?? null);

      const nextFullName = fullName !== undefined ? fullName : current.full_name;
      const nextGender = gender !== undefined ? gender : current.gender;
      const nextAvatarId = avatarId ?? current.avatar_id;
      const nextLanguage = preferredLanguage ?? current.preferred_language;

      const updated = await sql`
        UPDATE profiles
        SET
          full_name = ${nextFullName},
          gender = ${nextGender},
          avatar_id = ${nextAvatarId},
          preferred_language = ${nextLanguage}
        WHERE firebase_uid = ${decoded.uid}
        RETURNING *
      `;

      res.status(200).json({ profile: updated[0] });
      return;
    }

    if (req.method === 'DELETE') {
      res.status(409).json({
        error: 'Use POST /api/account with action "delete" to delete account data.',
      });
      return;
    }

    res.setHeader('Allow', 'GET, POST, PATCH, DELETE, OPTIONS');
    res.status(405).json({ error: 'Method not allowed.' });
  } catch (err) {
    console.error('Error in /api/profile:', err);
    const message = err instanceof Error ? err.message : 'Internal server error.';
    res.status(500).json({ error: message });
  }
}
