import {
  applyCors,
  parseJsonBody,
  verifyAuth,
  type ApiRequest,
  type ApiResponse,
} from './_lib/auth.js';
import { sql } from './_lib/db.js';

const REPORT_FORMAT = 'sadhana-japa-passbook';
const MAX_IMPORT_SESSIONS = 5000;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

interface PassbookSession {
  id: string;
  mantra_name: string;
  mode: 'mala_108' | 'unlimited';
  chants_count: number;
  malas_completed: number;
  points_earned: number;
  started_at: string;
  ended_at: string;
}

interface PassbookReport {
  format: typeof REPORT_FORMAT;
  version: 1;
  exported_at: string;
  user: { email: string };
  sessions: PassbookSession[];
}

interface ImportSession {
  id: string;
  mantra_name: string;
  mode: 'mala_108' | 'unlimited';
  chants_count: number;
  started_at: string;
  ended_at: string;
}

function buildReport(email: string, rows: Record<string, unknown>[]): PassbookReport {
  return {
    format: REPORT_FORMAT,
    version: 1,
    exported_at: new Date().toISOString(),
    user: { email },
    sessions: rows.map((row) => ({
      id: String(row.id),
      mantra_name: String(row.mantra_name),
      mode: row.mode === 'mala_108' ? 'mala_108' : 'unlimited',
      chants_count: Number(row.chants_count),
      malas_completed: Number(row.malas_completed ?? 0),
      points_earned: Number(row.points_earned ?? 0),
      started_at: new Date(String(row.started_at)).toISOString(),
      ended_at: new Date(String(row.ended_at)).toISOString(),
    })),
  };
}

function parseImportSessions(report: unknown): ImportSession[] | null {
  if (!report || typeof report !== 'object') return null;
  const candidate = report as Record<string, unknown>;
  if (
    candidate.format !== REPORT_FORMAT ||
    candidate.version !== 1 ||
    !Array.isArray(candidate.sessions) ||
    candidate.sessions.length === 0 ||
    candidate.sessions.length > MAX_IMPORT_SESSIONS
  ) {
    return null;
  }

  const ids = new Set<string>();
  const sessions: ImportSession[] = [];
  for (const raw of candidate.sessions) {
    if (!raw || typeof raw !== 'object') return null;
    const row = raw as Record<string, unknown>;
    if (
      typeof row.id !== 'string' ||
      !UUID_PATTERN.test(row.id) ||
      ids.has(row.id) ||
      typeof row.mantra_name !== 'string' ||
      !row.mantra_name.trim() ||
      row.mantra_name.trim().length > 120 ||
      (row.mode !== 'mala_108' && row.mode !== 'unlimited') ||
      typeof row.chants_count !== 'number' ||
      !Number.isInteger(row.chants_count) ||
      row.chants_count < 1 ||
      row.chants_count > 10800 ||
      typeof row.started_at !== 'string' ||
      typeof row.ended_at !== 'string'
    ) {
      return null;
    }

    const startedAt = Date.parse(row.started_at);
    const endedAt = Date.parse(row.ended_at);
    if (
      Number.isNaN(startedAt) ||
      Number.isNaN(endedAt) ||
      endedAt < startedAt ||
      endedAt > Date.now() + 5 * 60 * 1000
    ) {
      return null;
    }

    ids.add(row.id);
    sessions.push({
      id: row.id,
      mantra_name: row.mantra_name.trim(),
      mode: row.mode,
      chants_count: row.chants_count,
      started_at: new Date(startedAt).toISOString(),
      ended_at: new Date(endedAt).toISOString(),
    });
  }

  return sessions;
}

async function handleDelete(uid: string, res: ApiResponse) {
  const [pending, deleted] = await sql.transaction([
    sql`
      UPDATE profiles
      SET deletion_pending = true
      WHERE firebase_uid = ${uid}
      RETURNING firebase_uid
    `,
    sql`
      DELETE FROM profiles
      WHERE firebase_uid = ${uid}
        AND deletion_pending = true
      RETURNING firebase_uid
    `,
  ]);
  if (!pending.length) {
    res.status(404).json({ error: 'Profile not found.' });
    return;
  }
  if (!deleted.length) {
    res.status(500).json({
      error: 'Account data could not be deleted. Please try again or contact support.',
    });
    return;
  }

  res.status(200).json({ deleted: true });
}

async function handleImport(uid: string, reportValue: unknown, res: ApiResponse) {
  const sessions = parseImportSessions(reportValue);
  if (!sessions) {
    res.status(400).json({
      error: `Invalid passbook report. Upload a version 1 ${REPORT_FORMAT} JSON file with valid session records.`,
    });
    return;
  }

  const encodedSessions = JSON.stringify(sessions);
  const [lockedProfiles, importRows] = await sql.transaction([
    sql`
      SELECT firebase_uid, deletion_pending
      FROM profiles
      WHERE firebase_uid = ${uid}
      FOR UPDATE
    `,
    sql`
      WITH input_sessions AS MATERIALIZED (
        SELECT *
        FROM jsonb_to_recordset(${encodedSessions}::jsonb) AS imported(
          id uuid,
          mantra_name text,
          mode text,
          chants_count integer,
          started_at timestamptz,
          ended_at timestamptz
        )
      ),
      total_before AS MATERIALIZED (
        SELECT COALESCE(SUM(chants_count), 0)::bigint AS chants
        FROM japa_sessions
        WHERE user_id = ${uid}
      ),
      missing_sessions AS MATERIALIZED (
        SELECT imported.*
        FROM input_sessions AS imported
        WHERE EXISTS (
          SELECT 1
          FROM profiles
          WHERE firebase_uid = ${uid}
            AND deletion_pending = false
        )
          AND NOT EXISTS (
            SELECT 1
            FROM japa_sessions AS existing
            WHERE existing.id = imported.id
          )
      ),
      credited_sessions AS (
        SELECT
          missing_sessions.*,
          total_before.chants
            + SUM(missing_sessions.chants_count) OVER (
              ORDER BY missing_sessions.ended_at, missing_sessions.id
              ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
            ) AS chants_so_far
        FROM missing_sessions
        CROSS JOIN total_before
      ),
      inserted_sessions AS (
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
          id,
          ${uid},
          mantra_name,
          mode,
          chants_count,
          CASE WHEN mode = 'mala_108' THEN FLOOR(chants_count::numeric / 108)::int ELSE 0 END,
          (
            FLOOR(chants_so_far::numeric / 108)
            - FLOOR((chants_so_far - chants_count)::numeric / 108)
          )::int,
          started_at,
          ended_at
        FROM credited_sessions
        ON CONFLICT (id) DO NOTHING
        RETURNING id, user_id, points_earned, ended_at
      ),
      inserted_transactions AS (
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
        FROM inserted_sessions
        WHERE points_earned > 0
        ON CONFLICT (session_id, transaction_type) WHERE session_id IS NOT NULL DO NOTHING
        RETURNING id
      ),
      inserted_count AS (
        SELECT COUNT(*)::int AS count
        FROM inserted_sessions
        CROSS JOIN (SELECT COUNT(*) FROM inserted_transactions) AS transaction_rows
      ),
      point_total AS (
        SELECT FLOOR((
          total_before.chants + COALESCE((
            SELECT SUM(chants_count)
            FROM credited_sessions
          ), 0)
        )::numeric / 108)::bigint AS points
        FROM total_before
      ),
      activity_dates AS (
        SELECT DISTINCT activity_date
        FROM (
          SELECT (ended_at AT TIME ZONE 'Asia/Kolkata')::date AS activity_date
          FROM japa_sessions
          WHERE user_id = ${uid}
          UNION
          SELECT (ended_at AT TIME ZONE 'Asia/Kolkata')::date AS activity_date
          FROM credited_sessions
        ) AS all_activity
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
        total_punya_points = point_total.points,
        current_streak = CASE
          WHEN streak.last_date >= (now() AT TIME ZONE 'Asia/Kolkata')::date - 1 THEN streak.days
          ELSE 0
        END,
        last_japa_date = streak.last_date
      FROM point_total, streak, inserted_count
      WHERE firebase_uid = ${uid}
        AND deletion_pending = false
      RETURNING inserted_count.count AS imported
    `,
  ]);

  if (!lockedProfiles.length) {
    res.status(404).json({ error: 'Profile not found. Initialize profile before restoring a passbook.' });
    return;
  }
  if (lockedProfiles[0].deletion_pending) {
    res.status(410).json({ error: 'Account deletion is in progress.' });
    return;
  }
  if (!importRows.length) {
    res.status(500).json({ error: 'Passbook import could not update the profile.' });
    return;
  }

  res.status(200).json({
    imported: Number(importRows[0].imported ?? 0),
    profile: importRows[0],
  });
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (applyCors(req, res)) return;

  const decoded = await verifyAuth(req, res);
  if (!decoded) return;

  try {
    if (req.method === 'GET') {
      const rows = await sql`
        SELECT id, mantra_name, mode, chants_count, malas_completed, points_earned, started_at, ended_at
        FROM japa_sessions
        WHERE user_id = ${decoded.uid}
        ORDER BY ended_at, id
      `;
      const report = buildReport(decoded.email ?? '', rows);
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="sadhana-japa-passbook-${new Date().toISOString().slice(0, 10)}.json"`
      );
      res.status(200).end(JSON.stringify(report, null, 2));
      return;
    }

    if (req.method === 'POST') {
      const body = parseJsonBody<Record<string, unknown>>(req);
      if (!body || typeof body.action !== 'string') {
        res.status(400).json({ error: 'Provide an account action.' });
        return;
      }

      if (body.action === 'delete') {
        await handleDelete(decoded.uid, res);
        return;
      }
      if (body.action === 'import') {
        await handleImport(decoded.uid, body.report, res);
        return;
      }
      res.status(400).json({ error: 'Unsupported account action.' });
      return;
    }

    res.setHeader('Allow', 'GET, POST, OPTIONS');
    res.status(405).json({ error: 'Method not allowed.' });
  } catch (err) {
    console.error('Error in /api/account:', err);
    const message = err instanceof Error ? err.message : 'Internal server error.';
    res.status(500).json({ error: message });
  }
}
