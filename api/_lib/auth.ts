import type { IncomingMessage, ServerResponse } from 'http';
import { createRemoteJWKSet, jwtVerify } from 'jose';

export interface ApiRequest extends IncomingMessage {
  body?: unknown;
  query?: Record<string, string | string[] | undefined>;
}

export interface ApiResponse extends ServerResponse {
  status(code: number): ApiResponse;
  json(body: unknown): void;
}

export interface VerifiedUser {
  uid: string;
  email?: string | null;
  name?: string | null;
}

let cachedJwks: ReturnType<typeof createRemoteJWKSet> | null = null;
let cachedAuthOrigin: string | null = null;

function getNeonAuthConfig() {
  const authUrl = process.env.VITE_NEON_AUTH_URL ?? process.env.NEON_AUTH_URL;
  if (!authUrl) {
    throw new Error('Missing VITE_NEON_AUTH_URL environment variable.');
  }

  const jwksUrl =
    process.env.NEON_JWKS_URL ?? `${authUrl.replace(/\/+$/, '')}/.well-known/jwks.json`;

  if (!cachedJwks) {
    cachedJwks = createRemoteJWKSet(new URL(jwksUrl));
  }
  if (!cachedAuthOrigin) {
    cachedAuthOrigin = new URL(authUrl).origin;
  }

  return { jwks: cachedJwks, authOrigin: cachedAuthOrigin };
}

export function applyCors(req: ApiRequest, res: ApiResponse): boolean {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return true;
  }

  return false;
}

export async function verifyAuth(
  req: ApiRequest,
  res: ApiResponse
): Promise<VerifiedUser | null> {
  const authHeader = req.headers.authorization;
  const headerValue = Array.isArray(authHeader) ? authHeader[0] : authHeader;

  if (!headerValue || !headerValue.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing or invalid Authorization header.' });
    return null;
  }

  const token = headerValue.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Empty Bearer token.' });
    return null;
  }

  try {
    const { jwks, authOrigin } = getNeonAuthConfig();
    const { payload } = await jwtVerify(token, jwks, {
      issuer: authOrigin,
      audience: authOrigin,
    });

    if (!payload.sub) {
      res.status(401).json({ error: 'Token missing subject claim.' });
      return null;
    }

    return {
      uid: payload.sub,
      email: typeof payload.email === 'string' ? payload.email : null,
      name: typeof payload.name === 'string' ? payload.name : null,
    };
  } catch (err) {
    console.error('Neon Auth JWT verification failed:', err);
    res.status(401).json({ error: 'Invalid or expired authentication token.' });
    return null;
  }
}

export function parseJsonBody<T extends Record<string, unknown>>(req: ApiRequest): T | null {
  if (!req.body) return null;
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body) as T;
    } catch {
      return null;
    }
  }
  if (typeof req.body === 'object') {
    return req.body as T;
  }
  return null;
}
