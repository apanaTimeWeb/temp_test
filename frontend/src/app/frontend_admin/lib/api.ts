import { ApiResponseEnvelopeSchema,ApiResponseError,nonEmptyApiMessage } from '@/lib/apiSchema';
import { getAuthToken, getRefreshToken, isJwtExpiringSoon, refreshAuthSession } from '@/lib/auth';
import { readBrowserStorageItem } from '@/lib/browserStorage';
import { frontendRuntimeConfig } from '@/lib/env';
export type { ApiResponse,PaginationMeta,ValidationErrorItem } from '@/lib/apiSchema';

/** Global frontend HTTP transport. Feature modules must use this wrapper. */
export interface ApiFetchOptions extends RequestInit {
  /** Required for POST/PATCH/PUT/DELETE. Generate once per user intent and reuse on retry. */
  idempotencyKey?: string;
  /** Active next-intl locale. When omitted, use the document language / browser language / English. */
  locale?: string;
}

const MUTATING_METHODS = new Set(['POST', 'PATCH', 'PUT', 'DELETE']);
const AUTH_FAILURE_HTTP_STATUS = {
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
} as const;
const CSRF_COOKIE_NAMES = ['csrf_token', 'XSRF-TOKEN', 'csrfToken'] as const;

function readCsrfCookieToken(): string | null {
  if (typeof document === 'undefined' || !document.cookie) return null;
  for (const part of document.cookie.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const name = part.slice(0, idx).trim();
    if ((CSRF_COOKIE_NAMES as readonly string[]).includes(name)) {
      const value = part.slice(idx + 1).trim();
      if (value) return decodeURIComponent(value);
    }
  }
  return null;
}
const UUID_V4_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type ApiAuthFailureHandler = (error: ApiResponseError) => void;

let apiAuthFailureHandler: ApiAuthFailureHandler | null = null;

/** Register the host-owned redirect/session-expiry handler without coupling feature code to routing. */
export function configureApiAuthFailureHandler(handler: ApiAuthFailureHandler | null): void {
  apiAuthFailureHandler = handler;
}

/** Create one key per user intent, not once per transport retry. */
export function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    const key = crypto.randomUUID();
    if (UUID_V4_PATTERN.test(key)) return key;
  }
  throw new Error('Secure random UUID generation is unavailable; mutation was not started.');
}

function resolveRequestLocale(explicitLocale?: string): string {
  if (explicitLocale?.trim()) return explicitLocale.trim();
  if (typeof document !== 'undefined' && document.documentElement.lang?.trim()) {
    return document.documentElement.lang.trim();
  }
  if (typeof navigator !== 'undefined' && navigator.language?.trim()) return navigator.language.trim();
  return 'en';
}

const BRANCH_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function resolveRequestBranchScope(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const urlParam = new URLSearchParams(window.location.search).get('branch')?.trim();
    if (urlParam && BRANCH_UUID_RE.test(urlParam)) return urlParam;
    const storedResult = readBrowserStorageItem('admin_selected_branch');
    const storedVal = storedResult.available ? storedResult.value?.trim() : '';
    if (storedVal && BRANCH_UUID_RE.test(storedVal)) return storedVal;
    const cookieMatch = document.cookie.match(/(^| )admin_selected_branch=([^;]+)/);
    const cookieVal = cookieMatch?.[2] ? decodeURIComponent(cookieMatch[2]).trim() : '';
    if (cookieVal && BRANCH_UUID_RE.test(cookieVal)) return cookieVal;
  } catch {
    // Resilience in restricted environments
  }
  return null;
}

export async function apiFetch<TResponse = unknown>(path: string, options: ApiFetchOptions = {}): Promise<TResponse> {
  const method = (options.method ?? 'GET').toUpperCase();
  const idempotencyKey = options.idempotencyKey?.trim();
  if (MUTATING_METHODS.has(method) && (!idempotencyKey || !UUID_V4_PATTERN.test(idempotencyKey))) {
    throw new Error(`A UUIDv4 idempotencyKey is required for ${method} ${path}.`);
  }

  const baseUrl = frontendRuntimeConfig.NEXT_PUBLIC_API_BASE_URL.replace(/\/$/, '');
  const url = `${baseUrl}${path}`;
  const headers = new Headers(options.headers);
  if (!headers.has('Accept')) headers.set('Accept', 'application/json');
  if (options.body && typeof FormData !== 'undefined' && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const callerSuppliedAuth = headers.has('Authorization');
  if (typeof window !== 'undefined' && !callerSuppliedAuth) {
    let token = getAuthToken('admin');
    const hasRefresh = Boolean(getRefreshToken('admin'));
    if (hasRefresh && (!token || isJwtExpiringSoon(token, 60))) {
      const refreshed = await refreshAuthSession('admin', false);
      if (refreshed) token = refreshed;
    }
    if (token && token.trim().length > 0) {
      headers.set('Authorization', `Bearer ${token.trim()}`);
    }
  }
  headers.set('Accept-Language', resolveRequestLocale(options.locale));
  if (MUTATING_METHODS.has(method) && !headers.has('X-CSRF-Token')) {
    const csrfToken = readCsrfCookieToken();
    if (csrfToken) headers.set('X-CSRF-Token', csrfToken);
  }
  if (idempotencyKey) headers.set('Idempotency-Key', idempotencyKey);
  const branchScope = resolveRequestBranchScope();
  if (branchScope && !headers.has('X-Branch-Id')) {
    headers.set('X-Branch-Id', branchScope);
  }

  const { idempotencyKey: _idempotencyKey, locale: _locale, ...requestInit } = options;
  let response = await fetch(url, {
    ...requestInit,
    method,
    credentials: options.credentials ?? 'include',
    headers,
    cache: options.cache ?? 'no-store',
  });

  if (
    response.status === AUTH_FAILURE_HTTP_STATUS.UNAUTHORIZED &&
    typeof window !== 'undefined' &&
    !callerSuppliedAuth &&
    getRefreshToken('admin')
  ) {
    const nextToken = await refreshAuthSession('admin', true);
    if (nextToken) {
      const retryHeaders = new Headers(headers);
      retryHeaders.set('Authorization', `Bearer ${nextToken.trim()}`);
      if (MUTATING_METHODS.has(method)) {
        const freshCsrf = readCsrfCookieToken();
        if (freshCsrf) retryHeaders.set('X-CSRF-Token', freshCsrf);
      }
      response = await fetch(url, {
        ...requestInit,
        method,
        credentials: options.credentials ?? 'include',
        headers: retryHeaders,
        cache: options.cache ?? 'no-store',
      });
    }
  }

  let payload: unknown = null;
  let invalidJsonBody = false;
  // Fetch exposes a null body for responses whose HTTP semantics prohibit a body.
  // Checking the response body avoids coupling transport parsing to a magic status code.
  if (response.body !== null) {
    const contentType = response.headers.get('content-type') ?? '';
    if (contentType.includes('application/json')) {
      try { payload = await response.json(); } catch { invalidJsonBody = true; }
    } else {
      payload = await response.text();
    }
  }
  if (response.ok && invalidJsonBody) {
    throw new Error('The server returned an invalid JSON response.');
  }
  if (!response.ok) {
    const parsedEnvelope = ApiResponseEnvelopeSchema.safeParse(payload);
    const error = parsedEnvelope.success && !parsedEnvelope.data.success
      ? new ApiResponseError(nonEmptyApiMessage(parsedEnvelope.data.message, parsedEnvelope.data.statusCode, parsedEnvelope.data.errorCode), {
        errorCode: parsedEnvelope.data.errorCode,
        statusCode: parsedEnvelope.data.statusCode,
        requestId: parsedEnvelope.data.requestId,
        validationErrors: parsedEnvelope.data.validationErrors,
      })
      : new ApiResponseError(`Request failed with status ${response.status}`, { statusCode: response.status });
    const authFailureStatus = error.statusCode ?? response.status;
    if (authFailureStatus === AUTH_FAILURE_HTTP_STATUS.UNAUTHORIZED || authFailureStatus === AUTH_FAILURE_HTTP_STATUS.FORBIDDEN) {
      apiAuthFailureHandler?.(error);
      if (
        typeof window !== 'undefined' &&
        authFailureStatus === AUTH_FAILURE_HTTP_STATUS.FORBIDDEN &&
        error.errorCode === 'AUTH.MFA.ENROLLMENT_REQUIRED' &&
        !(window.location.pathname || '').endsWith('/settings_security')
      ) {
        window.location.replace('/admin/admin_settings/settings_security?view=login-security&forceMfaEnroll=1');
      }
    }
    throw error;
  }
  return payload as TResponse;
}
