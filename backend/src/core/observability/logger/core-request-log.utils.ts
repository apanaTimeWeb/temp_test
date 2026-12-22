// RESPONSIBILITY: Privacy-safe HTTP request correlation, IP masking/hashing, path/UA sanitization, and actor extraction for Winston logs.
// FLOW: HTTP request -> core-request-log.utils -> main.ts / CorePlatformIngressMiddleware / CoreApiExceptionFilter -> Winston

import { createHash, randomUUID } from 'node:crypto';
import { isIP } from 'node:net';

const SAFE_REQUEST_ID_RE = /^[A-Za-z0-9._:-]{8,64}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SAFE_ROLE_RE = /^[A-Z0-9_]{2,40}$/i;
const CONTROL_CHARS_RE = /[\r\n\t\u0000-\u001f\u007f]+/g;

export interface LoggableRequestLike {
  requestId?: string;
  method?: string;
  originalUrl?: string;
  url?: string;
  headers?: Readonly<Record<string, string | string[] | undefined>>;
  rawHeaders?: readonly string[];
  socket?: { readonly remoteAddress?: string };
  user?: Readonly<Record<string, unknown>>;
  tenantContext?: Readonly<Record<string, unknown>>;
}

export interface LoggableResponseLike {
  setHeader?(name: string, value: string): void;
  getHeader?(name: string): unknown;
}

export interface SafeActorLogContext {
  readonly actorId?: string;
  readonly role?: string;
  readonly libraryId?: string;
  readonly branchId?: string;
}

/** Reads a header from either parsed Express headers or Node rawHeaders without trusting proxy headers. */
function readHeaderValue(req: LoggableRequestLike, name: string): string | undefined {
  const lower = name.toLowerCase();
  const parsed = req.headers?.[lower];
  if (typeof parsed === 'string') return parsed;
  if (Array.isArray(parsed) && typeof parsed[0] === 'string') return parsed[0];
  if (Array.isArray(req.rawHeaders)) {
    for (let i = 0; i + 1 < req.rawHeaders.length; i += 2) {
      if (req.rawHeaders[i]?.toLowerCase() === lower) return req.rawHeaders[i + 1];
    }
  }
  return undefined;
}

/** Ensures a single safe requestId per HTTP request and mirrors it to the X-Request-Id response header. */
export function ensureRequestId(req: LoggableRequestLike, res?: LoggableResponseLike): string {
  if (typeof req.requestId === 'string' && SAFE_REQUEST_ID_RE.test(req.requestId)) {
    res?.setHeader?.('X-Request-Id', req.requestId);
    return req.requestId;
  }
  const incoming = readHeaderValue(req, 'x-request-id')?.trim();
  const requestId = incoming && SAFE_REQUEST_ID_RE.test(incoming) ? incoming : randomUUID();
  req.requestId = requestId;
  res?.setHeader?.('X-Request-Id', requestId);
  return requestId;
}

/** Returns socket peer IP only (never trusts spoofable X-Forwarded-For without explicit proxy config). */
export function extractClientIp(req: LoggableRequestLike): string | null {
  const raw = req.socket?.remoteAddress?.trim();
  if (!raw || raw.includes('%') || isIP(raw) === 0) return null;
  return raw.startsWith('::ffff:') && isIP(raw.slice(7)) === 4 ? raw.slice(7) : raw;
}

/** Returns GDPR-safe masked IP (e.g., 127.0.0.* or 2001:db8:*); returns raw IP only when LOG_RAW_IP=true. */
export function maskClientIp(ip: string | null, allowRaw = process.env.LOG_RAW_IP === 'true'): string | undefined {
  if (!ip) return undefined;
  if (allowRaw) return ip;
  if (isIP(ip) === 4) {
    const parts = ip.split('.');
    return `${parts[0]}.${parts[1]}.${parts[2]}.*`;
  }
  if (isIP(ip) === 6) {
    const groups = ip.split(':').filter(Boolean);
    return `${groups.slice(0, 2).join(':')}:*`;
  }
  return undefined;
}

/** Deterministic non-reversible short hash for correlating repeated requests/rate-limit hits without storing raw IP. */
export function hashClientIp(ip: string | null): string | undefined {
  if (!ip) return undefined;
  return createHash('sha256').update(ip).digest('hex').slice(0, 16);
}

/** Strips query string values (potential PII/tokens) and control chars from logged request URLs. */
export function sanitizeLogPath(rawUrl: string | undefined): string {
  const value = (rawUrl ?? '/').replace(CONTROL_CHARS_RE, ' ').trim();
  const pathOnly = value.split('?')[0]?.split('#')[0] || '/';
  return pathOnly.slice(0, 256);
}

/** Strips control chars and caps User-Agent length to prevent CRLF log injection and oversized entries. */
export function sanitizeUserAgent(req: LoggableRequestLike): string | undefined {
  const raw = readHeaderValue(req, 'user-agent');
  if (!raw) return undefined;
  const clean = raw.replace(CONTROL_CHARS_RE, ' ').trim().slice(0, 160);
  return clean.length > 0 ? clean : undefined;
}

/** Extracts non-PII verified actor/tenant identifiers populated by auth guards (never emails, phones, or tokens). */
export function extractActorContext(req: LoggableRequestLike): SafeActorLogContext {
  const tc = req.tenantContext;
  const u = req.user;
  const actorRaw = typeof tc?.actorId === 'string' ? tc.actorId : typeof u?.actorId === 'string' ? u.actorId : typeof u?.sub === 'string' ? u.sub : undefined;
  const libraryRaw = typeof tc?.libraryId === 'string' ? tc.libraryId : typeof u?.libraryId === 'string' ? u.libraryId : undefined;
  const branchRaw = typeof tc?.branchId === 'string' ? tc.branchId : typeof u?.branchId === 'string' ? u.branchId : undefined;
  const rolesArr = Array.isArray(tc?.roles) ? tc.roles : Array.isArray(u?.roles) ? u.roles : undefined;
  const roleRaw = typeof u?.role === 'string' ? u.role : typeof rolesArr?.[0] === 'string' ? rolesArr[0] : undefined;

  return {
    ...(actorRaw && UUID_RE.test(actorRaw) ? { actorId: actorRaw } : {}),
    ...(roleRaw && SAFE_ROLE_RE.test(roleRaw) ? { role: roleRaw.toUpperCase() } : {}),
    ...(libraryRaw && UUID_RE.test(libraryRaw) ? { libraryId: libraryRaw } : {}),
    ...(branchRaw && UUID_RE.test(branchRaw) ? { branchId: branchRaw } : {}),
  };
}

/** Configurable slow-request warning threshold in ms (default 1000ms). */
export function resolveSlowRequestThresholdMs(): number {
  const parsed = Number.parseInt(process.env.LOG_SLOW_REQUEST_MS ?? '1000', 10);
  return Number.isFinite(parsed) && parsed >= 100 && parsed <= 60000 ? parsed : 1000;
}
