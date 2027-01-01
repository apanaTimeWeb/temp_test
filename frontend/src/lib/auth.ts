import { StatusCodes } from 'http-status-codes';
import { removeBrowserStorageItem, writeBrowserStorageItem } from '@/lib/browserStorage';
import { frontendRuntimeConfig, getPublicAuthRuntimeConfig } from '@/lib/env';

/**
 * Host authentication, role-scoped session storage, and silent single-flight refresh helper.
 * Keys are isolated per role (`_superadmin`, `_admin`, `_manager`) so all portals can run simultaneously
 * in one browser without overwriting or logging out sibling portal sessions.
 */

export type AuthRole = 'superadmin' | 'admin' | 'manager';

export interface AuthSessionPayload {
  accessToken?: string;
  refreshToken?: string;
  expiresAt?: string;
  refreshExpiresAt?: string;
  mustChangePassword?: boolean;
  role?: string;
  userId?: string;
  sessionId?: string;
  email?: string;
  displayName?: string;
  name?: string;
  libraryId?: string;
  tenantId?: string;
  branchId?: string | null;
  branchName?: string;
  libraryName?: string;
  timezone?: string;
}

const ROLE_STORAGE_KEYS: Record<
  AuthRole,
  {
    readonly authToken: string;
    readonly refreshToken: string;
    readonly user: string;
    readonly mustChangePassword: string;
  }
> = {
  superadmin: {
    authToken: 'auth_token_superadmin',
    refreshToken: 'refresh_token_superadmin',
    user: 'user_superadmin',
    mustChangePassword: 'must_change_password_superadmin',
  },
  admin: {
    authToken: 'auth_token_admin',
    refreshToken: 'refresh_token_admin',
    user: 'user_admin',
    mustChangePassword: 'must_change_password_admin',
  },
  manager: {
    authToken: 'auth_token_manager',
    refreshToken: 'refresh_token_manager',
    user: 'user_manager',
    mustChangePassword: 'must_change_password_manager',
  },
};

const inFlightRefreshByRole = new Map<string, Promise<string | null>>();

function safeReadStorage(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

function safeRemoveStorage(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage?.removeItem(key);
  } catch {
    // Storage access resilience
  }
}

const authClearHandlers = new Set<() => void>();

/** Registers a cache-cleanup callback (e.g., TanStack Query `queryClient.clear()`) invoked whenever auth state is cleared. */
export function registerAuthClearHandler(handler: () => void): () => void {
  authClearHandlers.add(handler);
  return () => {
    authClearHandlers.delete(handler);
  };
}

function notifyAuthCleared(): void {
  for (const handler of authClearHandlers) {
    try {
      handler();
    } catch {
      // Never block logout/session cleanup on listener failure
    }
  }
}

function generateRefreshIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    bytes[6] = (bytes[6]! & 0x0f) | 0x40;
    bytes[8] = (bytes[8]! & 0x3f) | 0x80;
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
  }
  throw new Error('Secure CSPRNG is unavailable to generate a UUIDv4 Idempotency-Key.');
}

/** Normalizes backend/frontend role strings (`SUPERADMIN`, `LIBRARY_ADMIN`, `BRANCH_MANAGER`, etc.) into canonical portal roles. */
export function normalizeAuthRole(value: unknown): AuthRole | null {
  if (typeof value !== 'string') return null;
  const normalized = value.trim().toLowerCase();
  if (normalized === 'superadmin' || normalized === 'platform_admin' || normalized === 'platform_superadmin') {
    return 'superadmin';
  }
  if (normalized === 'admin' || normalized === 'library_admin') {
    return 'admin';
  }
  if (normalized === 'manager' || normalized === 'branch_manager' || normalized === 'staff') {
    return 'manager';
  }
  return null;
}

/** Infers owning portal role from an API endpoint URL or browser pathname. */
export function inferAuthRoleFromPathOrUrl(pathOrUrl?: string): AuthRole | null {
  if (!pathOrUrl || typeof pathOrUrl !== 'string') return null;
  const normalized = pathOrUrl.toLowerCase();
  if (
    normalized.includes('/api/v1/superadmin') ||
    normalized.startsWith('/superadmin') ||
    normalized.startsWith('/frontend_superadmin') ||
    normalized.includes('/frontend_superadmin/')
  ) {
    return 'superadmin';
  }
  if (
    normalized.includes('/api/v1/admin') ||
    normalized.startsWith('/admin') ||
    normalized.startsWith('/frontend_admin') ||
    normalized.includes('/frontend_admin/')
  ) {
    return 'admin';
  }
  if (
    normalized.includes('/api/v1/manager') ||
    normalized.startsWith('/manager') ||
    normalized.startsWith('/frontend_manager') ||
    normalized.includes('/frontend_manager/')
  ) {
    return 'manager';
  }
  return null;
}

/** Resolves the active portal role from explicit role, request URL, or `window.location.pathname`. */
export function inferAuthRoleFromContext(requestUrl?: string, explicitRole?: AuthRole): AuthRole | null {
  if (explicitRole) return explicitRole;
  const fromRequest = inferAuthRoleFromPathOrUrl(requestUrl);
  if (fromRequest) return fromRequest;
  if (typeof window !== 'undefined' && window.location?.pathname) {
    return inferAuthRoleFromPathOrUrl(window.location.pathname);
  }
  return null;
}

/** Decodes JWT payload claims safely (for client-side expiration timing & role inspection only). */
export function decodeJwtClaims(token: string): Record<string, unknown> | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3 || !parts[1]) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const pad = base64.length % 4 === 0 ? '' : '='.repeat(4 - (base64.length % 4));
    const decoded =
      typeof atob === 'function'
        ? atob(`${base64}${pad}`)
        : Buffer.from(`${base64}${pad}`, 'base64').toString('utf8');
    const parsed = JSON.parse(decoded) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Returns true only when a 3-part JWT carries a numeric `exp` claim expiring within `skewSeconds`. */
export function isJwtExpiringSoon(token: string, skewSeconds = 60): boolean {
  if (!token || token.split('.').length !== 3) return false;
  const claims = decodeJwtClaims(token);
  if (!claims || typeof claims.exp !== 'number' || !Number.isFinite(claims.exp)) {
    return false;
  }
  return claims.exp * 1000 <= Date.now() + skewSeconds * 1000;
}

function legacyTokenMatchesRole(token: string, role: AuthRole | null): boolean {
  if (!role) return true;
  const claims = decodeJwtClaims(token);
  const tokenRole = normalizeAuthRole(claims?.role ?? (Array.isArray(claims?.roles) ? claims.roles[0] : undefined));
  if (tokenRole) return tokenRole === role;
  const legacyUserRaw = safeReadStorage('user') || safeReadStorage('admin_user');
  if (!legacyUserRaw) return false;
  try {
    const parsed = JSON.parse(legacyUserRaw) as { role?: unknown };
    return normalizeAuthRole(parsed.role) === role;
  } catch {
    return false;
  }
}

export function getRoleStorageKeys(role: AuthRole) {
  return ROLE_STORAGE_KEYS[role];
}

export function persistAuthSession(sessionData: AuthSessionPayload): void {
  if (typeof window === 'undefined') return;
  try {
    const tokenClaims =
      typeof sessionData.accessToken === 'string' ? decodeJwtClaims(sessionData.accessToken) : null;
    const role =
      normalizeAuthRole(sessionData.role) ??
      normalizeAuthRole(tokenClaims?.role) ??
      inferAuthRoleFromContext();

    if (role) {
      const keys = ROLE_STORAGE_KEYS[role];
      if (typeof sessionData.accessToken === 'string' && sessionData.accessToken.length > 0) {
        writeBrowserStorageItem(keys.authToken, sessionData.accessToken);
      }
      if (typeof sessionData.refreshToken === 'string' && sessionData.refreshToken.length > 0) {
        writeBrowserStorageItem(keys.refreshToken, sessionData.refreshToken);
      }
      let resolvedTimezone = typeof sessionData.timezone === 'string' && sessionData.timezone.trim() ? sessionData.timezone.trim() : undefined;
      let resolvedLibraryName = typeof sessionData.libraryName === 'string' && sessionData.libraryName.trim() ? sessionData.libraryName.trim() : undefined;
      let resolvedBranchName = typeof sessionData.branchName === 'string' && sessionData.branchName.trim() ? sessionData.branchName.trim() : undefined;
      if (!resolvedTimezone || !resolvedLibraryName || !resolvedBranchName) {
        const existingRaw = safeReadStorage(keys.user);
        if (existingRaw) {
          try {
            const existingParsed = JSON.parse(existingRaw) as { timezone?: unknown; libraryName?: unknown; branchName?: unknown };
            if (!resolvedTimezone && typeof existingParsed?.timezone === 'string' && existingParsed.timezone.trim()) {
              resolvedTimezone = existingParsed.timezone.trim();
            }
            if (!resolvedLibraryName && typeof existingParsed?.libraryName === 'string' && existingParsed.libraryName.trim()) {
              resolvedLibraryName = existingParsed.libraryName.trim();
            }
            if (!resolvedBranchName && typeof existingParsed?.branchName === 'string' && existingParsed.branchName.trim()) {
              resolvedBranchName = existingParsed.branchName.trim();
            }
          } catch {
            // Ignore parse error
          }
        }
      }
      writeBrowserStorageItem(
        keys.user,
        JSON.stringify({
          ...sessionData,
          role,
          ...(resolvedTimezone ? { timezone: resolvedTimezone } : {}),
          ...(resolvedLibraryName ? { libraryName: resolvedLibraryName } : {}),
          ...(resolvedBranchName ? { branchName: resolvedBranchName } : {}),
        }),
      );
      if (sessionData.mustChangePassword) {
        writeBrowserStorageItem(keys.mustChangePassword, 'true');
      } else {
        removeBrowserStorageItem(keys.mustChangePassword);
      }
      return;
    }

    if (typeof sessionData.accessToken === 'string' && sessionData.accessToken.length > 0) {
      writeBrowserStorageItem('auth_token', sessionData.accessToken);
    }
    writeBrowserStorageItem('user', JSON.stringify(sessionData));
    if (sessionData.mustChangePassword) {
      writeBrowserStorageItem('must_change_password', 'true');
    } else {
      removeBrowserStorageItem('must_change_password');
    }
  } catch {
    // Storage access resilience
  }
}

export function getAuthToken(role?: AuthRole): string | null {
  if (typeof window === 'undefined') return null;
  const resolvedRole = inferAuthRoleFromContext(undefined, role);
  if (resolvedRole) {
    const scoped = safeReadStorage(ROLE_STORAGE_KEYS[resolvedRole].authToken);
    if (scoped && scoped.trim().length > 0) return scoped.trim();
  }
  const legacy = safeReadStorage('auth_token') || safeReadStorage('token');
  if (legacy && legacy.trim().length > 0 && legacyTokenMatchesRole(legacy.trim(), resolvedRole)) {
    return legacy.trim();
  }
  return null;
}

export function getRefreshToken(role?: AuthRole): string | null {
  if (typeof window === 'undefined') return null;
  const resolvedRole = inferAuthRoleFromContext(undefined, role);
  if (!resolvedRole) return safeReadStorage('refresh_token')?.trim() || null;
  const scoped = safeReadStorage(ROLE_STORAGE_KEYS[resolvedRole].refreshToken);
  return scoped && scoped.trim().length > 0 ? scoped.trim() : null;
}

export interface CurrentUserPayload extends AuthSessionPayload {
  id?: string;
  [key: string]: unknown;
}

export function getCurrentUser(role?: AuthRole): CurrentUserPayload | null {
  if (typeof window === 'undefined') return null;
  const resolvedRole = inferAuthRoleFromContext(undefined, role);
  if (resolvedRole) {
    const scopedRaw = safeReadStorage(ROLE_STORAGE_KEYS[resolvedRole].user);
    if (scopedRaw) {
      try {
        return JSON.parse(scopedRaw) as CurrentUserPayload;
      } catch {
        // Fallback below
      }
    }
  }
  try {
    const stored = safeReadStorage('user') || safeReadStorage('admin_user');
    if (stored) {
      const parsed = JSON.parse(stored) as { role?: unknown; [key: string]: unknown };
      const parsedRole = normalizeAuthRole(parsed.role);
      if (!resolvedRole || parsedRole === resolvedRole) {
        return parsed as CurrentUserPayload;
      }
    }
  } catch {
    // Fallback
  }
  return null;
}

export function clearMustChangePassword(role?: AuthRole): void {
  if (typeof window === 'undefined') return;
  const resolvedRole = inferAuthRoleFromContext(undefined, role);
  if (resolvedRole) {
    safeRemoveStorage(ROLE_STORAGE_KEYS[resolvedRole].mustChangePassword);
    const userRaw = safeReadStorage(ROLE_STORAGE_KEYS[resolvedRole].user);
    if (userRaw) {
      try {
        const parsed = JSON.parse(userRaw) as Record<string, unknown>;
        if (parsed && typeof parsed === 'object' && parsed.mustChangePassword) {
          writeBrowserStorageItem(ROLE_STORAGE_KEYS[resolvedRole].user, JSON.stringify({ ...parsed, mustChangePassword: false }));
        }
      } catch {
        // Safe ignore
      }
    }
  }
  safeRemoveStorage('must_change_password');
}

export function clearAuthState(role?: AuthRole): void {
  if (typeof window === 'undefined') return;
  const resolvedRole = role ? normalizeAuthRole(role) : inferAuthRoleFromContext();

  if (resolvedRole) {
    const keys = ROLE_STORAGE_KEYS[resolvedRole];
    safeRemoveStorage(keys.authToken);
    safeRemoveStorage(keys.refreshToken);
    safeRemoveStorage(keys.user);
    safeRemoveStorage(keys.mustChangePassword);

    // Clear legacy shared keys ONLY if they belong to this same role so sibling portals stay intact.
    const legacyUser = safeReadStorage('user') || safeReadStorage('admin_user');
    if (legacyUser) {
      try {
        const parsed = JSON.parse(legacyUser) as { role?: unknown };
        if (normalizeAuthRole(parsed.role) === resolvedRole) {
          safeRemoveStorage('auth_token');
          safeRemoveStorage('user');
          safeRemoveStorage('token');
          safeRemoveStorage('admin_user');
        }
      } catch {
        // Ignore parse failures
      }
    } else if (safeReadStorage('auth_token') && legacyTokenMatchesRole(safeReadStorage('auth_token')!, resolvedRole)) {
      safeRemoveStorage('auth_token');
      safeRemoveStorage('token');
    }
    if (resolvedRole === 'admin') {
      safeRemoveStorage('admin_selected_branch');
      document.cookie = 'admin_selected_branch=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT;';
    }
    notifyAuthCleared();
    return;
  }

  try {
    for (const r of ['superadmin', 'admin', 'manager'] as const) {
      const keys = ROLE_STORAGE_KEYS[r];
      safeRemoveStorage(keys.authToken);
      safeRemoveStorage(keys.refreshToken);
      safeRemoveStorage(keys.user);
      safeRemoveStorage(keys.mustChangePassword);
    }
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    localStorage.removeItem('admin_user');
    localStorage.removeItem('must_change_password');
    localStorage.removeItem('admin_selected_branch');
    sessionStorage.clear();
    document.cookie = 'auth_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT;';
    document.cookie = 'admin_selected_branch=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT;';
    document.cookie = 'session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT;';
    document.cookie = 'token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT;';
  } catch {
    // Storage access resilience
  }
  notifyAuthCleared();
}

async function runWithCrossTabLock<T>(lockName: string, fn: () => Promise<T>): Promise<T | null> {
  if (typeof navigator !== 'undefined' && navigator.locks && typeof navigator.locks.request === 'function') {
    const lockController = new AbortController();
    const lockTimer = setTimeout(() => lockController.abort(), 12_000);
    try {
      return await navigator.locks.request(lockName, { signal: lockController.signal }, async () => {
        clearTimeout(lockTimer);
        return fn();
      });
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return null;
      }
      throw err;
    } finally {
      clearTimeout(lockTimer);
    }
  }
  return fn();
}

function buildRefreshEndpointUrl(path: string): string {
  // Keep /api/auth/* relative to same-origin Next.js rewrites (matching apiFetch /api/auth/* behavior).
  if (path.startsWith('/api/auth/') || path.startsWith('http')) return path;
  const baseUrl = frontendRuntimeConfig?.NEXT_PUBLIC_API_BASE_URL
    ? frontendRuntimeConfig.NEXT_PUBLIC_API_BASE_URL.replace(/\/$/, '')
    : '';
  return !baseUrl ? path : `${baseUrl}${path}`;
}

/**
 * Silently rotates the refresh token for `role` and persists the fresh access+refresh pair.
 * Deduplicates concurrent in-tab calls and coordinates across tabs via Web Locks API when available.
 */
export async function refreshAuthSession(role?: AuthRole, force = false): Promise<string | null> {
  if (typeof window === 'undefined') return null;
  const resolvedRole = inferAuthRoleFromContext(undefined, role);
  const lockKey = resolvedRole ?? 'default';

  const existingPromise = inFlightRefreshByRole.get(lockKey);
  if (existingPromise) {
    if (!force) return existingPromise;
    await existingPromise.catch(() => null);
    const afterWait = inFlightRefreshByRole.get(lockKey);
    if (afterWait) return afterWait;
  }

  const task = runWithCrossTabLock(`libraryos_auth_refresh_${lockKey}`, async () => {
    if (!force) {
      const current = getAuthToken(resolvedRole ?? undefined);
      if (current && !isJwtExpiringSoon(current, 30)) {
        return current;
      }
    }

    const refreshToken = getRefreshToken(resolvedRole ?? undefined);
    const refreshPath = getPublicAuthRuntimeConfig().NEXT_PUBLIC_AUTH_REFRESH_PATH;
    const endpoint = buildRefreshEndpointUrl(refreshPath);
    const fetchController = new AbortController();
    const fetchTimer = setTimeout(() => fetchController.abort(), 10_000);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        credentials: 'include',
        cache: 'no-store',
        signal: fetchController.signal,
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          'Idempotency-Key': generateRefreshIdempotencyKey(),
        },
        body: JSON.stringify(refreshToken ? { refreshToken } : {}),
      });

      // Only clear session on 401 (expired/invalid refresh token); never nuke all tabs on transient 403/5xx.
      if (res.status === StatusCodes.UNAUTHORIZED) {
        clearAuthState(resolvedRole ?? undefined);
        return null;
      }
      if (!res.ok) {
        return null;
      }

      const json = (await res.json()) as { success?: unknown; data?: AuthSessionPayload | null };
      if (!json?.success || !json.data || typeof json.data.accessToken !== 'string' || !json.data.accessToken) {
        return null;
      }

      persistAuthSession({
        ...json.data,
        role: json.data.role ?? resolvedRole ?? undefined,
      });
      return json.data.accessToken;
    } catch {
      return null;
    } finally {
      clearTimeout(fetchTimer);
    }
  }).finally(() => {
    inFlightRefreshByRole.delete(lockKey);
  });

  inFlightRefreshByRole.set(lockKey, task);
  return task;
}

/**
 * Best-effort backend session revocation during logout so the refresh token cannot be reused later.
 */
export async function revokeSessionBestEffort(role?: AuthRole): Promise<void> {
  if (typeof window === 'undefined') return;
  const resolvedRole = inferAuthRoleFromContext(undefined, role);
  const refreshToken = getRefreshToken(resolvedRole ?? undefined);
  try {
    const logoutPath = getPublicAuthRuntimeConfig().NEXT_PUBLIC_AUTH_LOGOUT_PATH;
    const endpoint = buildRefreshEndpointUrl(logoutPath);
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'Idempotency-Key': generateRefreshIdempotencyKey(),
    };
    const csrfMatch = document.cookie.match(/(?:^|;\s*)(?:csrf_token|XSRF-TOKEN|csrfToken)=([^;]+)/);
    if (csrfMatch?.[1]) headers['X-CSRF-Token'] = decodeURIComponent(csrfMatch[1]);
    await fetch(endpoint, {
      method: 'POST',
      credentials: 'include',
      keepalive: true,
      headers,
      body: JSON.stringify(refreshToken ? { refreshToken } : {}),
    });
  } catch {
    // Best-effort revocation; local auth clear always proceeds.
  }
}
