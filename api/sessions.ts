import {
  applyCors,
  getApiErrorMessage,
  parseJsonBody,
  verifyAuth,
  type ApiRequest,
  type ApiResponse,
} from './_lib/auth.js';
import { sql } from './_lib/db.js';

const VALID_MODES = new Set(['mala_108', 'unlimited']);
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

interface CreateSessionPayload {
  session_id?: unknown;
  mantra_name?: unknown;
  mode?: unknown;
  chants_count?: unknown;
  started_at?: unknown;
  ended_at?: unknown;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (applyCors(req, res)) return;

  const decoded = await verifyAuth(req, res);
  if (!decoded) return;

  try {
    if (req.method === 'GET') {
      const [sessions, transactions] = await Promise.all([sql`
        SELECT *
        FROM japa_sessions
        WHERE user_id = ${decoded.uid}
        ORDER BY ended_at DESC
      `, sql`
        SELECT id, transaction_type, points, description, session_id, created_at
        FROM punya_transactions
        WHERE user_id = ${decoded.uid}
        ORDER BY created_at DESC, id DESC
      `]);
      res.status(200).json({ sessions, transactions });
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

      let sessionId: string | null = null;
      if (body.session_id !== undefined) {
        if (typeof body.session_id !== 'string' || !UUID_PATTERN.test(body.session_id)) {
          res.status(400).json({ error: 'session_id must be a valid UUID.' });
          return;
        }
        sessionId = body.session_id;
      }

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
        if (parsedEnded.getTime() > Date.now() + 5 * 60 * 1000) {
          res.status(400).json({ error: 'ended_at cannot be more than five minutes in the future.' });
          return;
        }
        endedAt = parsedEnded.toISOString();
      }

      const [lockedProfiles, insertedRows, updatedProfileRows] = await sql.transaction([
        sql`
          SELECT firebase_uid,
                 COALESCE((to_jsonb(profiles)->>'deletion_pending')::boolean, false) AS deletion_pending
          FROM profiles
          WHERE firebase_uid = ${decoded.uid}
          FOR UPDATE
        `,
        sql`
          WITH inserted_session AS (
          INSERT INTO japa_sessions (
            id,
            user_id,
            mantra_name,
            mode,
            chants_count,
            malas_completed,
            points_earned,
            started_at,
            ended_at
          )
          SELECT
            COALESCE(${sessionId}::uuid, gen_random_uuid()),
            ${decoded.uid},
            ${mantraName},
            ${mode},
            ${chantsCount},
            CASE WHEN ${mode} = 'mala_108' THEN GREATEST(
              0,
              FLOOR((COALESCE((
                SELECT SUM(chants_count)
                FROM japa_sessions
                WHERE user_id = ${decoded.uid}
                  AND mode = 'mala_108'
              ), 0) + ${chantsCount})::numeric / 108)
              - FLOOR(COALESCE((
                SELECT SUM(chants_count)
                FROM japa_sessions
                WHERE user_id = ${decoded.uid}
                  AND mode = 'mala_108'
              ), 0)::numeric / 108)
            )::int ELSE 0 END,
            GREATEST(
              0,
              FLOOR((COALESCE((
                SELECT SUM(chants_count)
                FROM japa_sessions
                WHERE user_id = ${decoded.uid}
              ), 0) + ${chantsCount})::numeric / 108)
              - FLOOR(COALESCE((
                SELECT SUM(chants_count)
                FROM japa_sessions
                WHERE user_id = ${decoded.uid}
              ), 0)::numeric / 108)
            )::int,
            ${startedAt},
            ${endedAt}
            WHERE EXISTS (
              SELECT 1
              FROM profiles
              WHERE firebase_uid = ${decoded.uid}
                AND COALESCE((to_jsonb(profiles)->>'deletion_pending')::boolean, false) = false
            )
          ON CONFLICT (id) DO NOTHING
          RETURNING *
          ),
          inserted_credit AS (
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
            FROM inserted_session
            WHERE points_earned > 0
            RETURNING id
          )
          SELECT * FROM inserted_session
          UNION ALL
          SELECT *
          FROM japa_sessions
          WHERE id = ${sessionId}::uuid
            AND user_id = ${decoded.uid}
            AND NOT EXISTS (SELECT 1 FROM inserted_session)
        `,
        sql`
          WITH activity_dates AS (
            SELECT DISTINCT (ended_at AT TIME ZONE 'Asia/Kolkata')::date AS activity_date
            FROM japa_sessions
            WHERE user_id = ${decoded.uid}
          ),
          ranked_dates AS (
            SELECT
              activity_date,
              MAX(activity_date) OVER () AS latest_date,
              ROW_NUMBER() OVER (ORDER BY activity_date DESC) AS position
            FROM activity_dates
          ),
          streak AS (
            SELECT
              MAX(latest_date) AS last_date,
              COALESCE(
                COUNT(*) FILTER (WHERE latest_date - activity_date = position - 1),
                0
              )::int AS days
            FROM ranked_dates
          )
          UPDATE profiles
          SET
            total_punya_points = GREATEST(0, COALESCE((
              SELECT SUM(CASE
                WHEN transaction_type = 'credit' THEN points
                ELSE -points
              END)
              FROM punya_transactions
              WHERE user_id = ${decoded.uid}
            ), 0))::bigint,
            current_streak = CASE
              WHEN streak.last_date >= (now() AT TIME ZONE 'Asia/Kolkata')::date - 1 THEN streak.days
              ELSE 0
            END,
            last_japa_date = streak.last_date
          FROM streak
          WHERE firebase_uid = ${decoded.uid}
            AND COALESCE((to_jsonb(profiles)->>'deletion_pending')::boolean, false) = false
          RETURNING *
        `,
      ]);

      if (!lockedProfiles.length) {
        res.status(404).json({ error: 'Profile not found. Initialize profile via GET /api/profile first.' });
        return;
      }
      if (lockedProfiles[0].deletion_pending) {
        res.status(410).json({ error: 'Account deletion is in progress.' });
        return;
      }
      if (!insertedRows.length) {
        res.status(409).json({ error: 'The session ID is already in use by another account.' });
        return;
      }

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
    res.status(500).json({ error: getApiErrorMessage(err, 'Internal server error.') });
  }
}
