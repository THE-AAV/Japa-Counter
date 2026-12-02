import { applyCors, parseJsonBody, verifyAuth, type ApiRequest, type ApiResponse } from './_lib/auth.js';
import { sql } from './_lib/db.js';

const VALID_MODES = new Set(['mala_108', 'unlimited']);

interface CreateSessionPayload {
  mantra_name?: unknown;
  mode?: unknown;
  chants_count?: unknown;
  malas_completed?: unknown;
  started_at?: unknown;
  ended_at?: unknown;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (applyCors(req, res)) return;

  const decoded = await verifyAuth(req, res);
  if (!decoded) return;

  try {
    if (req.method === 'GET') {
      const sessions = await sql`
        SELECT *
        FROM japa_sessions
        WHERE user_id = ${decoded.uid}
        ORDER BY ended_at DESC
      `;
      res.status(200).json({ sessions });
      return;
    }

    if (req.method === 'POST') {
      const body = parseJsonBody<CreateSessionPayload>(req);
      if (!body) {
        res.status(400).json({ error: 'Invalid JSON request body.' });
        return;
      }

      if (typeof body.mantra_name !== 'string' || !body.mantra_name.trim()) {
        res.status(400).json({ error: 'mantra_name is required.' });
        return;
      }
      const mantraName = body.mantra_name.trim();
      if (mantraName.length > 120) {
        res.status(400).json({ error: 'mantra_name must be 120 characters or fewer.' });
        return;
      }

      if (typeof body.mode !== 'string' || !VALID_MODES.has(body.mode)) {
        res.status(400).json({ error: "mode must be 'mala_108' or 'unlimited'." });
        return;
      }
      const mode = body.mode as 'mala_108' | 'unlimited';

      const chantsCount = body.chants_count;
      if (
        typeof chantsCount !== 'number' ||
        !Number.isInteger(chantsCount) ||
        chantsCount <= 0 ||
        chantsCount > 10800
      ) {
        res.status(400).json({ error: 'chants_count must be an integer between 1 and 10800.' });
        return;
      }

      let malasCompleted = 0;
      if (body.malas_completed !== undefined) {
        if (
          typeof body.malas_completed !== 'number' ||
          !Number.isInteger(body.malas_completed) ||
          body.malas_completed < 0 ||
          body.malas_completed > 100
        ) {
          res.status(400).json({ error: 'malas_completed must be an integer between 0 and 100.' });
          return;
        }
        malasCompleted = body.malas_completed;
      } else if (mode === 'mala_108') {
        malasCompleted = Math.floor(chantsCount / 108);
      }

      if (typeof body.started_at !== 'string' || Number.isNaN(Date.parse(body.started_at))) {
        res.status(400).json({ error: 'started_at must be a valid ISO timestamp.' });
        return;
      }
      const startedAt = new Date(body.started_at).toISOString();

      let endedAt = new Date().toISOString();
      if (body.ended_at !== undefined) {
        if (typeof body.ended_at !== 'string' || Number.isNaN(Date.parse(body.ended_at))) {
          res.status(400).json({ error: 'ended_at must be a valid ISO timestamp.' });
          return;
        }
        const parsedEnded = new Date(body.ended_at);
        if (parsedEnded.getTime() < Date.parse(startedAt)) {
          res.status(400).json({ error: 'ended_at cannot be earlier than started_at.' });
          return;
        }
        endedAt = parsedEnded.toISOString();
      }

      // Calculate points strictly on the server
      const pointsEarned = mode === 'mala_108' ? malasCompleted * 100 : chantsCount * 1;

      const existingProfile = await sql`
        SELECT firebase_uid FROM profiles WHERE firebase_uid = ${decoded.uid} LIMIT 1
      `;
      if (existingProfile.length === 0) {
        res.status(404).json({ error: 'Profile not found. Initialize profile via GET /api/profile first.' });
        return;
      }

      const [insertedRows, updatedProfileRows] = await sql.transaction([
        sql`
          INSERT INTO japa_sessions (
            user_id,
            mantra_name,
            mode,
            chants_count,
            malas_completed,
            points_earned,
            started_at,
            ended_at
          )
          VALUES (
            ${decoded.uid},
            ${mantraName},
            ${mode},
            ${chantsCount},
            ${malasCompleted},
            ${pointsEarned},
            ${startedAt},
            ${endedAt}
          )
          RETURNING *
        `,
        sql`
          UPDATE profiles
          SET
            total_punya_points = COALESCE(total_punya_points, 0) + ${pointsEarned},
            current_streak = CASE
              WHEN last_japa_date IS NULL THEN 1
              WHEN last_japa_date = (now() AT TIME ZONE 'Asia/Kolkata')::date THEN GREATEST(COALESCE(current_streak, 0), 1)
              WHEN last_japa_date = ((now() AT TIME ZONE 'Asia/Kolkata')::date - INTERVAL '1 day')::date THEN COALESCE(current_streak, 0) + 1
              ELSE 1
            END,
            last_japa_date = (now() AT TIME ZONE 'Asia/Kolkata')::date
          WHERE firebase_uid = ${decoded.uid}
          RETURNING *
        `,
      ]);

      res.status(201).json({
        session: insertedRows[0],
        profile: updatedProfileRows[0],
      });
      return;
    }

    res.setHeader('Allow', 'GET, POST, OPTIONS');
    res.status(405).json({ error: 'Method not allowed.' });
  } catch (err) {
    console.error('Error in /api/sessions:', err);
    const message = err instanceof Error ? err.message : 'Internal server error.';
    res.status(500).json({ error: message });
  }
}
