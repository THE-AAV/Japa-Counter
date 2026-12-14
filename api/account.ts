import {
  applyCors,
  getApiErrorMessage,
  parseJsonBody,
  verifyAuth,
  type ApiRequest,
  type ApiResponse,
} from './_lib/auth.js';
import { sql } from './_lib/db.js';

async function handleDelete(uid: string, res: ApiResponse) {
  const deleted = await sql`
    DELETE FROM profiles
    WHERE firebase_uid = ${uid}
    RETURNING firebase_uid
  `;
  if (!deleted.length) {
    res.status(404).json({ error: 'Profile not found.' });
    return;
  }

  res.status(200).json({ deleted: true });
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (applyCors(req, res)) return;

  const decoded = await verifyAuth(req, res);
  if (!decoded) return;

  try {
    if (req.method === 'GET') {
      const [profiles, rows] = await Promise.all([
        sql`
          SELECT sadhaka_id
          FROM profiles
          WHERE firebase_uid = ${decoded.uid}
          LIMIT 1
        `,
        sql`
          SELECT id, mantra_name, mode, chants_count, malas_completed, points_earned, started_at, ended_at
          FROM japa_sessions
          WHERE user_id = ${decoded.uid}
          ORDER BY ended_at, id
        `,
      ]);
      res.status(200).json({
        exported_at: new Date().toISOString(),
        user: {
          email: decoded.email ?? '',
          sadhaka_id: profiles[0]?.sadhaka_id ?? '',
        },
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
      });
      return;
    }

    if (req.method === 'POST') {
      const body = parseJsonBody<Record<string, unknown>>(req);
      if (body?.action !== 'delete') {
        res.status(400).json({ error: 'Unsupported account action.' });
        return;
      }
      await handleDelete(decoded.uid, res);
      return;
    }

    res.setHeader('Allow', 'GET, POST, OPTIONS');
    res.status(405).json({ error: 'Method not allowed.' });
  } catch (err) {
    console.error('Error in /api/account:', err);
    res.status(500).json({ error: getApiErrorMessage(err, 'Internal server error.') });
  }
}
