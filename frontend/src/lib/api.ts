/**
 * Host API client implementation.
 * Wraps native fetch and provides standard request/response handling,
 * including idempotency, envelope validation, and mock auth fallbacks.
 */
import {
  ApiResponseError,
  ApiResponseEnvelopeSchema,
  nonEmptyApiMessage,
  type ApiResponse,
} from '@/lib/apiSchema';
import {
  getAuthToken,
  getRefreshToken,
  inferAuthRoleFromContext,
  isJwtExpiringSoon,
  refreshAuthSession,
} from '@/lib/auth';
import { frontendRuntimeConfig } from '@/lib/env';
import { logger } from '@/lib/logger';
import { StatusCodes } from 'http-status-codes';
export type { ApiResponse, PaginationMeta, ValidationErrorItem } from '@/lib/apiSchema';
export { ApiResponseError, ApiResponseEnvelopeSchema, nonEmptyApiMessage };

export type ApiFetchResult<T> = 0 extends 1 & T
  ? any
  : [T] extends [Response]
    ? Response
    : [T] extends [ApiResponse<unknown>]
      ? T
      : ApiResponse<T>;

export interface ApiFetchOptions extends RequestInit {
  /** Required for POST/PATCH/PUT/DELETE in admin workflows. Generate once per user intent and reuse on retry. */
  idempotencyKey?: string;
  /** Active next-intl locale. When omitted, use the document language / browser language / English. */
  locale?: string;
}

const MUTATING_METHODS = new Set(['POST', 'PATCH', 'PUT', 'DELETE']);
const AUTH_FAILURE_HTTP_STATUS = {
  UNAUTHORIZED: StatusCodes.UNAUTHORIZED,
  FORBIDDEN: StatusCodes.FORBIDDEN,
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

export function configureApiAuthFailureHandler(handler: ApiAuthFailureHandler | null): void {
  apiAuthFailureHandler = handler;
}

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

export interface ApiSuccess<T> {
  success: true;
  message: string;
  data: T;
  meta?: { total: number; page: number; limit: number; totalPages: number; hasNextPage: boolean; hasPrevPage: boolean };
  requestId: string;
}

export interface ApiFailure {
  success: false;
  message: string;
  data: null;
  error?: string;
  errorCode: string;
  statusCode: number;
  requestId: string;
  validationErrors?: Array<{ field: string; message: string }>;
}

function isSameOrApiOriginUrl(urlString: string, baseUrl: string): boolean {
  if (urlString.startsWith('//')) return false;
  if (!urlString.startsWith('http')) return true;
  try {
    const targetOrigin = new URL(urlString).origin;
    if (baseUrl && targetOrigin === new URL(baseUrl).origin) return true;
    return typeof window !== 'undefined' && targetOrigin === window.location.origin;
  } catch {
    return false;
  }
}

function isAuthEndpointUrl(urlString: string): boolean {
  try {
    const parsed = urlString.startsWith('http')
      ? new URL(urlString)
      : new URL(urlString, typeof window !== 'undefined' ? window.location.origin : 'http://localhost');
    return parsed.pathname.startsWith('/api/auth/');
  } catch {
    return false;
  }
}

export async function apiFetch(input: string | URL | Request, init?: ApiFetchOptions): Promise<Response>;
export async function apiFetch<T = any>(endpoint: string | URL | Request, options?: ApiFetchOptions): Promise<ApiFetchResult<T>>;
export async function apiFetch<T = any>(input: string | URL | Request, init?: ApiFetchOptions): Promise<ApiFetchResult<T> | Response> {
  const urlString = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;

  // Public auth transport returns the raw Response (with parsed JSON props attached safely)
  // so PublicAuth*Api clients can inspect status codes & validationErrors directly.
  if (isAuthEndpointUrl(urlString)) {
    const authMethod = (init?.method ?? 'GET').toUpperCase();
    const authHeaders = new Headers(init?.headers);
    if (!authHeaders.has('Accept-Language')) {
      authHeaders.set('Accept-Language', resolveRequestLocale(init?.locale));
    }
    if (MUTATING_METHODS.has(authMethod) && !authHeaders.has('X-CSRF-Token')) {
      const csrfToken = readCsrfCookieToken();
      if (csrfToken) authHeaders.set('X-CSRF-Token', csrfToken);
    }
    if (authHeaders.has('X-Idempotency-Key') && !authHeaders.has('Idempotency-Key')) {
      const legacyAuthKey = authHeaders.get('X-Idempotency-Key')?.trim();
      if (legacyAuthKey) authHeaders.set('Idempotency-Key', legacyAuthKey);
    }
    if (authHeaders.has('X-Idempotency-Key')) authHeaders.delete('X-Idempotency-Key');
    const authIdempotencyKey = init?.idempotencyKey?.trim();
    if (authIdempotencyKey && !authHeaders.has('Idempotency-Key')) {
      authHeaders.set('Idempotency-Key', authIdempotencyKey);
    } else if (MUTATING_METHODS.has(authMethod) && !authHeaders.has('Idempotency-Key')) {
      logger.warn('apiFetch: mutating auth request omitted idempotencyKey', { method: authMethod, url: urlString });
    }
    const { idempotencyKey: _authIdempotencyKey, locale: _authLocale, ...authRequestInit } = init || {};

    try {
      const res = await fetch(input, {
        ...authRequestInit,
        credentials: authRequestInit.credentials ?? 'include',
        method: authMethod,
        headers: authHeaders,
      });
      const contentType = res.headers.get('content-type') ?? '';
      if (contentType.includes('application/json')) {
        try {
          const text = await res.clone().text();
          const parsed: unknown = text ? JSON.parse(text) : null;
          if (parsed && typeof parsed === 'object') {
            for (const [key, val] of Object.entries(parsed)) {
              if (key in res) continue;
              try {
                (res as unknown as Record<string, unknown>)[key] = val;
              } catch {
                // Ignore read-only Response properties
              }
            }
          }
        } catch {
          // Leave res as-is for caller to handle invalid JSON
        }
        return res as unknown as ApiFetchResult<T>;
      }
      if (process.env.NODE_ENV === 'production' || frontendRuntimeConfig?.NEXT_PUBLIC_FRONTEND_DEMO_MODE !== 'true') {
        return res as unknown as ApiFetchResult<T>;
      }
    } catch (err) {
      if (process.env.NODE_ENV === 'production' || frontendRuntimeConfig?.NEXT_PUBLIC_FRONTEND_DEMO_MODE !== 'true') {
        throw err;
      }
    }

    let role = 'manager';
    let email = 'manager@library.com';
    try {
      if (init?.body && typeof init.body === 'string') {
        const bodyObj = JSON.parse(init.body);
        if (bodyObj.role) role = bodyObj.role;
        if (bodyObj.email) email = bodyObj.email;
      }
    } catch {
      // Ignore parse failure and keep defaults
    }

    const mockData = {
      success: true,
      message: 'Accepted',
      data: { role, email },
      requestId: 'mock-auth-req-1',
    };
    const syntheticRes = new Response(JSON.stringify(mockData), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
    Object.assign(syntheticRes, mockData);
    return syntheticRes as unknown as ApiFetchResult<T>;
  }

  const method = (init?.method ?? 'GET').toUpperCase();
  const idempotencyKey = init?.idempotencyKey?.trim();
  if (MUTATING_METHODS.has(method) && idempotencyKey && !UUID_V4_PATTERN.test(idempotencyKey)) {
    throw new Error(`A UUIDv4 idempotencyKey is required for ${method} ${urlString}.`);
  }

  const baseUrl = frontendRuntimeConfig?.NEXT_PUBLIC_API_BASE_URL
    ? frontendRuntimeConfig.NEXT_PUBLIC_API_BASE_URL.replace(/\/$/, '')
    : '';
  const finalUrl = urlString.startsWith('http') || !baseUrl ? urlString : `${baseUrl}${urlString}`;
  const isSameOrApiOrigin = isSameOrApiOriginUrl(urlString, baseUrl);

  const headers = new Headers(init?.headers);
  if (!headers.has('Accept')) headers.set('Accept', 'application/json');
  if (init?.body && typeof FormData !== 'undefined' && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const targetRole = inferAuthRoleFromContext(urlString);
  const callerSuppliedAuth = headers.has('Authorization');
  if (isSameOrApiOrigin && typeof window !== 'undefined' && !callerSuppliedAuth) {
    let token = getAuthToken(targetRole ?? undefined);
    const hasRefresh = Boolean(getRefreshToken(targetRole ?? undefined));
    if (hasRefresh && (!token || isJwtExpiringSoon(token, 60))) {
      const refreshed = await refreshAuthSession(targetRole ?? undefined, false);
      if (refreshed) token = refreshed;
    }
    if (token && token.trim().length > 0) {
      headers.set('Authorization', `Bearer ${token.trim()}`);
    }
  }
  if (!headers.has('Accept-Language')) {
    headers.set('Accept-Language', resolveRequestLocale(init?.locale));
  }
  if (isSameOrApiOrigin && MUTATING_METHODS.has(method) && !headers.has('X-CSRF-Token')) {
    const csrfToken = readCsrfCookieToken();
    if (csrfToken) headers.set('X-CSRF-Token', csrfToken);
  }
  // SEC-12: Normalize duplicate X-Idempotency-Key into canonical Idempotency-Key so backend never throws 400 conflict.
  if (headers.has('X-Idempotency-Key') && !headers.has('Idempotency-Key')) {
    headers.set('Idempotency-Key', headers.get('X-Idempotency-Key')!.trim());
  }
  if (headers.has('X-Idempotency-Key')) headers.delete('X-Idempotency-Key');
  if (idempotencyKey) headers.set('Idempotency-Key', idempotencyKey);
  else if (isSameOrApiOrigin && MUTATING_METHODS.has(method) && !headers.has('Idempotency-Key')) {
    logger.warn('apiFetch: mutating request omitted idempotencyKey; generating fallback UUIDv4', { method, url: urlString });
    headers.set('Idempotency-Key', createIdempotencyKey());
  }

  const { idempotencyKey: _idempotencyKey, locale: _locale, ...requestInit } = init || {};
  let response = await fetch(finalUrl, {
    ...requestInit,
    credentials: requestInit.credentials ?? (isSameOrApiOrigin ? 'include' : 'omit'),
    method,
    headers,
  });

  if (
    isSameOrApiOrigin &&
    response.status === AUTH_FAILURE_HTTP_STATUS.UNAUTHORIZED &&
    typeof window !== 'undefined' &&
    !callerSuppliedAuth &&
    !urlString.includes('/api/auth/') &&
    getRefreshToken(targetRole ?? undefined)
  ) {
    const nextToken = await refreshAuthSession(targetRole ?? undefined, true);
    if (nextToken) {
      const retryHeaders = new Headers(headers);
      retryHeaders.set('Authorization', `Bearer ${nextToken.trim()}`);
      if (MUTATING_METHODS.has(method)) {
        const rotatedCsrf = readCsrfCookieToken();
        if (rotatedCsrf) retryHeaders.set('X-CSRF-Token', rotatedCsrf);
      }
      response = await fetch(finalUrl, {
        ...requestInit,
        credentials: requestInit.credentials ?? 'include',
        method,
        headers: retryHeaders,
      });
    }
  }

  let payload: unknown = null;
  let invalidJsonBody = false;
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
        error.errorCode === 'AUTH.MFA.ENROLLMENT_REQUIRED'
      ) {
        const p = window.location.pathname || '';
        const target = p.startsWith('/manager') || p.startsWith('/frontend_manager')
          ? '/manager/manager_settings/settings_security?tab=2fa&forceMfaEnroll=1'
          : p.startsWith('/admin') || p.startsWith('/frontend_admin')
            ? '/admin/admin_settings/settings_security?view=login-security&forceMfaEnroll=1'
            : null;
        if (target && !p.endsWith('/settings_security')) {
          window.location.replace(target);
        }
      }
    }
    throw error;
  }

  if (payload && typeof payload === 'object') {
    for (const [key, val] of Object.entries(payload)) {
      if (key in response) continue;
      try {
        (response as unknown as Record<string, unknown>)[key] = val;
      } catch {
        // Ignore read-only Response properties
      }
    }
  }
  return (payload !== null ? payload : response) as ApiFetchResult<T>;
}

export const fetchApi = apiFetch;

/** Fetches an authenticated private binary asset (e.g., avatar/photo/doc) as a Blob; returns null on 404. */
export async function apiFetchBlob(url: string, init?: { signal?: AbortSignal }): Promise<Blob | null> {
  const baseUrl = frontendRuntimeConfig?.NEXT_PUBLIC_API_BASE_URL
    ? frontendRuntimeConfig.NEXT_PUBLIC_API_BASE_URL.replace(/\/$/, '')
    : '';
  const finalUrl = url.startsWith('http') || !baseUrl ? url : `${baseUrl}${url}`;
  const isSameOrApiOrigin = isSameOrApiOriginUrl(url, baseUrl);
  const targetRole = inferAuthRoleFromContext(url);
  const headers = new Headers();
  if (isSameOrApiOrigin && typeof window !== 'undefined') {
    let token = getAuthToken(targetRole ?? undefined);
    const hasRefresh = Boolean(getRefreshToken(targetRole ?? undefined));
    if (hasRefresh && (!token || isJwtExpiringSoon(token, 60))) {
      const refreshed = await refreshAuthSession(targetRole ?? undefined, false);
      if (refreshed) token = refreshed;
    }
    if (token && token.trim().length > 0) {
      headers.set('Authorization', `Bearer ${token.trim()}`);
    }
  }
  let response = await fetch(finalUrl, {
    method: 'GET',
    credentials: isSameOrApiOrigin ? 'include' : 'omit',
    headers,
    signal: init?.signal,
  });
  if (
    isSameOrApiOrigin &&
    response.status === AUTH_FAILURE_HTTP_STATUS.UNAUTHORIZED &&
    typeof window !== 'undefined' &&
    getRefreshToken(targetRole ?? undefined)
  ) {
    const nextToken = await refreshAuthSession(targetRole ?? undefined, true);
    if (nextToken) {
      headers.set('Authorization', `Bearer ${nextToken.trim()}`);
      response = await fetch(finalUrl, {
        method: 'GET',
        credentials: 'include',
        headers,
        signal: init?.signal,
      });
    }
  }
  if (response.status === StatusCodes.NOT_FOUND) return null;
  if (!response.ok) {
    throw new ApiResponseError(`Request failed with status ${response.status}`, { statusCode: response.status });
  }
  return response.blob();
}
