import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import type { IncomingMessage } from 'node:http';
import { getServerConfig } from '../config/env.ts';

export type AdminRole = 'organizer' | 'coordinator';

interface AdminTokenPayload {
  role: AdminRole;
  eventScope?: string;
  label?: string;
  iat: number;
  exp: number;
}

export interface AdminSessionContext {
  role: AdminRole;
  eventScope?: string;
  label: string;
}

export interface IssuedAdminSession {
  authenticated: true;
  token: string;
  expiresAt: string;
  role: AdminRole;
  eventScope?: string;
  label: string;
}

function sha256Digest(value: string): Buffer {
  return createHash('sha256').update(value).digest();
}

export function hashCoordinatorPin(pin: string): string {
  const { sessionSecret } = getServerConfig();
  return createHmac('sha256', sessionSecret)
    .update(`coord-pin:${pin.trim()}`)
    .digest('hex');
}

export function verifyOrganizerPin(candidate: string): boolean {
  const clean = candidate.trim();
  if (!clean) return false;
  const expected = getServerConfig().organizerPin;
  return timingSafeEqual(sha256Digest(expected), sha256Digest(clean));
}

function signPayload(encodedPayload: string, secret: string): string {
  return createHmac('sha256', secret).update(encodedPayload).digest('base64url');
}

export function issueAdminSessionToken(options?: {
  role?: AdminRole;
  eventScope?: string;
  label?: string;
}): IssuedAdminSession {
  const { sessionSecret, adminTokenTtlMs } = getServerConfig();
  const now = Date.now();
  const exp = now + adminTokenTtlMs;
  const role: AdminRole = options?.role === 'coordinator' ? 'coordinator' : 'organizer';
  const label = options?.label?.trim() || (role === 'organizer' ? 'Lead Organizer' : 'Event Coordinator');
  const payload: AdminTokenPayload = {
    role,
    ...(options?.eventScope ? { eventScope: options.eventScope } : {}),
    label,
    iat: now,
    exp,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = signPayload(encodedPayload, sessionSecret);

  return {
    authenticated: true,
    token: `${encodedPayload}.${signature}`,
    expiresAt: new Date(exp).toISOString(),
    role,
    ...(options?.eventScope ? { eventScope: options.eventScope } : {}),
    label,
  };
}

export function parseAdminSessionToken(token: string): AdminSessionContext | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, providedSig] = parts;
  if (!encodedPayload || !providedSig) return null;

  const { sessionSecret } = getServerConfig();
  const expectedSig = signPayload(encodedPayload, sessionSecret);

  const a = Buffer.from(providedSig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const raw = Buffer.from(encodedPayload, 'base64url').toString('utf8');
    const parsed = JSON.parse(raw) as Partial<AdminTokenPayload>;
    const validRole = parsed.role === 'organizer' || parsed.role === 'coordinator';
    if (!validRole || typeof parsed.exp !== 'number' || parsed.exp <= Date.now()) {
      return null;
    }
    return {
      role: parsed.role as AdminRole,
      ...(typeof parsed.eventScope === 'string' && parsed.eventScope ? { eventScope: parsed.eventScope } : {}),
      label: typeof parsed.label === 'string' && parsed.label ? parsed.label : 'Organizer',
    };
  } catch {
    return null;
  }
}

export function verifyAdminSessionToken(token: string): boolean {
  return parseAdminSessionToken(token) !== null;
}

export function resolveAdminSession(req: IncomingMessage): AdminSessionContext | null {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.toLowerCase().startsWith('bearer ')) {
    const credential = authHeader.slice(7).trim();
    const tokenSession = parseAdminSessionToken(credential);
    if (tokenSession) return tokenSession;
    if (verifyOrganizerPin(credential)) {
      return { role: 'organizer', label: 'Lead Organizer' };
    }
  }

  const pinHeader = req.headers['x-organizer-pin'];
  if (typeof pinHeader === 'string' && verifyOrganizerPin(pinHeader)) {
    return { role: 'organizer', label: 'Lead Organizer' };
  }

  return null;
}

export function isRequestAdminAuthorized(req: IncomingMessage): boolean {
  return resolveAdminSession(req) !== null;
}

export function extractSubmittedPin(req: IncomingMessage): string {
  const pinHeader = req.headers['x-organizer-pin'];
  if (typeof pinHeader === 'string' && pinHeader.trim()) {
    return pinHeader.trim();
  }
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.toLowerCase().startsWith('bearer ')) {
    return authHeader.slice(7).trim();
  }
  return '';
}

export function computePassVerifyCode(
  regId: string,
  passId: string,
  rollNo: string,
  email: string
): string {
  const { sessionSecret } = getServerConfig();
  return createHmac('sha256', sessionSecret)
    .update(`pass:${regId.toUpperCase()}:${passId}:${rollNo.toUpperCase()}:${email.toLowerCase()}`)
    .digest('hex')
    .slice(0, 12)
    .toUpperCase();
}

export function isPassVerifyCodeValid(expectedCode: string, candidateCode: string): boolean {
  const cleanCandidate = candidateCode.trim().toUpperCase();
  if (cleanCandidate.length !== expectedCode.length) return false;
  return timingSafeEqual(Buffer.from(expectedCode, 'utf8'), Buffer.from(cleanCandidate, 'utf8'));
}
