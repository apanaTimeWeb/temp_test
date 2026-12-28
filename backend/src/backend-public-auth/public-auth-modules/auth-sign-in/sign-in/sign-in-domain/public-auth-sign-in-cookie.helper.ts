// RESPONSIBILITY: Pure HTTP cookie parser/serializer for dual-mode HttpOnly refresh cookie auth (SEC-08).
// FLOW: PublicAuthSignInCommandController -> parseRefreshCookie / buildRefreshCookieHeader / buildClearRefreshCookieHeader

export const AUTH_REFRESH_COOKIE_NAME = 'libos_rt';

/** Reads a named cookie from a raw HTTP `Cookie` header without external cookie-parser dependency. */
export function parseCookieValue(cookieHeader: string | string[] | undefined, cookieName: string): string | null {
  const raw = Array.isArray(cookieHeader) ? cookieHeader.join('; ') : cookieHeader;
  if (!raw || typeof raw !== 'string') return null;
  for (const part of raw.split(';')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const name = part.slice(0, eqIdx).trim();
    if (name !== cookieName) continue;
    const val = part.slice(eqIdx + 1).trim();
    if (!val) return null;
    try {
      return decodeURIComponent(val);
    } catch {
      return val;
    }
  }
  return null;
}

function resolveCookieAttributes(env: NodeJS.ProcessEnv = process.env): { secure: boolean; sameSite: 'Lax' | 'Strict' | 'None'; domain?: string } {
  const nodeEnv = (env.NODE_ENV ?? '').trim().toLowerCase();
  const explicitSecure = (env.AUTH_COOKIE_SECURE ?? '').trim().toLowerCase();
  const secure = explicitSecure ? explicitSecure === 'true' : nodeEnv === 'production';
  const rawSameSite = (env.AUTH_COOKIE_SAME_SITE ?? 'lax').trim().toLowerCase();
  const sameSite: 'Lax' | 'Strict' | 'None' = rawSameSite === 'strict' ? 'Strict' : rawSameSite === 'none' && secure ? 'None' : 'Lax';
  const domain = (env.AUTH_COOKIE_DOMAIN ?? '').trim() || undefined;
  return { secure, sameSite, ...(domain ? { domain } : {}) };
}

/** Formats an HttpOnly refresh token `Set-Cookie` header value. */
export function buildRefreshCookieHeader(token: string, expiresAtIso: string, env: NodeJS.ProcessEnv = process.env): string {
  const maxAgeSec = Math.max(60, Math.floor((Date.parse(expiresAtIso) - Date.now()) / 1000));
  const attrs = resolveCookieAttributes(env);
  const parts = [
    `${AUTH_REFRESH_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'HttpOnly',
    'Path=/',
    `Max-Age=${maxAgeSec}`,
    `SameSite=${attrs.sameSite}`,
  ];
  if (attrs.secure) parts.push('Secure');
  if (attrs.domain) parts.push(`Domain=${attrs.domain}`);
  return parts.join('; ');
}

/** Formats an expiring `Set-Cookie` header clearing the HttpOnly refresh cookie. */
export function buildClearRefreshCookieHeader(env: NodeJS.ProcessEnv = process.env): string {
  const attrs = resolveCookieAttributes(env);
  const parts = [
    `${AUTH_REFRESH_COOKIE_NAME}=`,
    'HttpOnly',
    'Path=/',
    'Max-Age=0',
    `SameSite=${attrs.sameSite}`,
  ];
  if (attrs.secure) parts.push('Secure');
  if (attrs.domain) parts.push(`Domain=${attrs.domain}`);
  return parts.join('; ');
}
