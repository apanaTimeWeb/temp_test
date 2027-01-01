// RESPONSIBILITY: Defines enums, error codes, and operational constants for public auth sign-in.
// FLOW: PublicAuthSignInConstants -> DTOs / Exceptions / Services / Repositories

/**
 * Approved navigation-context role identifiers accepted by the public sign-in endpoint.
 * Server-side authorization always remains authoritative via role_user_assignments.
 */
export enum PublicAuthSignInRole {
  SUPERADMIN = 'superadmin',
  ADMIN = 'admin',
  MANAGER = 'manager',
}

export const PublicAuthRoleIds = [
  PublicAuthSignInRole.SUPERADMIN,
  PublicAuthSignInRole.ADMIN,
  PublicAuthSignInRole.MANAGER,
] as const;

export type PublicAuthRole = (typeof PublicAuthRoleIds)[number];

/** Deterministic precedence when a unified login omits `role` and a user holds multiple assignments. */
export const PUBLIC_AUTH_ROLE_PRIORITY: readonly PublicAuthRole[] = [
  PublicAuthSignInRole.SUPERADMIN,
  PublicAuthSignInRole.ADMIN,
  PublicAuthSignInRole.MANAGER,
] as const;

/** Maximum consecutive failed sign-in attempts within the lockout window before temporary lockout (Rule 54). */
export const PUBLIC_AUTH_SIGN_IN_LOCKOUT_MAX_ATTEMPTS = 5;

/** Lockout observation window in minutes. */
export const PUBLIC_AUTH_SIGN_IN_LOCKOUT_WINDOW_MINUTES = 15;

/** Centralized public-auth rate-limit tier identifier (ISSUE-132). */
export const PUBLIC_AUTH_SIGN_IN_RATE_TIER = 'PUBLIC_AUTH_STRICT' as const;

/** Default authenticated session lifetime in hours (legacy alias for tests/compat). */
export const PUBLIC_AUTH_SIGN_IN_SESSION_TTL_HOURS = 8;

/** Short-lived bearer access token lifetime in minutes (auto-renewed via POST /auth/refresh). */
export const PUBLIC_AUTH_ACCESS_TOKEN_TTL_MINUTES = 15;

/** Refresh token & persistent session lifetime in days. */
export const PUBLIC_AUTH_REFRESH_TOKEN_TTL_DAYS = 7;

/** Local PostgreSQL statement timeout (ms) enforced inside sign-in/refresh/logout transactions (Rule 97). */
export const PUBLIC_AUTH_SIGN_IN_TX_TIMEOUT_MS = 10_000;

/** Canonical placeholder UUID for anonymous LOGIN_FAILED outbox aggregate_id (outbox_events has UUID NOT NULL, no FK). */
export const PUBLIC_AUTH_SIGN_IN_ANONYMOUS_AGGREGATE_ID = '00000000-0000-0000-0000-000000000000';

/** Machine-readable error codes (DOMAIN.ENTITY.REASON) and i18n keys for sign-in failures. */
export const PUBLIC_AUTH_SIGN_IN_ERRORS = {
  VALIDATION_FAILED: {
    error: 'VALIDATION_ERROR',
    errorCode: 'VALIDATION.DTO.FAILED',
    messageKey: 'errors.auth_sign_in.validationFailed',
  },
  INVALID_CREDENTIALS: {
    error: 'UNAUTHORIZED',
    errorCode: 'AUTH.SIGN_IN.INVALID_CREDENTIALS',
    messageKey: 'errors.auth_sign_in.invalidCredentials',
  },
  ACCOUNT_LOCKED: {
    error: 'TOO_MANY_REQUESTS',
    errorCode: 'AUTH.SIGN_IN.ACCOUNT_LOCKED',
    messageKey: 'errors.auth_sign_in.accountLocked',
  },
  ACCOUNT_INACTIVE: {
    error: 'FORBIDDEN',
    errorCode: 'AUTH.SIGN_IN.ACCOUNT_INACTIVE',
    messageKey: 'errors.auth_sign_in.accountInactive',
  },
  ROLE_NOT_ASSIGNED: {
    error: 'FORBIDDEN',
    errorCode: 'AUTH.SIGN_IN.ROLE_NOT_ASSIGNED',
    messageKey: 'errors.auth_sign_in.roleNotAssigned',
  },
  LIBRARY_INACTIVE: {
    error: 'FORBIDDEN',
    errorCode: 'AUTH.LIBRARY_INACTIVE',
    messageKey: 'errors.auth_sign_in.libraryInactive',
  },
  IP_NOT_ALLOWED: {
    error: 'FORBIDDEN',
    errorCode: 'AUTH.SIGN_IN.IP_NOT_ALLOWED',
    messageKey: 'errors.auth_sign_in.ipNotAllowed',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'AUTH.SIGN_IN.DATABASE_UNAVAILABLE',
    messageKey: 'errors.auth_sign_in.databaseUnavailable',
  },
  IDEMPOTENCY_CONFLICT: {
    error: 'CONFLICT',
    errorCode: 'AUTH.SIGN_IN.IDEMPOTENCY_CONFLICT',
    messageKey: 'errors.auth_sign_in.idempotencyConflict',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'AUTH.SIGN_IN.TRANSACTION_FAILED',
    messageKey: 'errors.auth_sign_in.transactionFailed',
  },
  REFRESH_TOKEN_INVALID: {
    error: 'UNAUTHORIZED',
    errorCode: 'AUTH.SIGN_IN.REFRESH_TOKEN_INVALID',
    messageKey: 'errors.auth_sign_in.refreshTokenInvalid',
  },
  REFRESH_TOKEN_EXPIRED: {
    error: 'UNAUTHORIZED',
    errorCode: 'AUTH.SIGN_IN.REFRESH_TOKEN_EXPIRED',
    messageKey: 'errors.auth_sign_in.refreshTokenExpired',
  },
  REFRESH_TOKEN_REVOKED: {
    error: 'UNAUTHORIZED',
    errorCode: 'AUTH.SIGN_IN.REFRESH_TOKEN_REVOKED',
    messageKey: 'errors.auth_sign_in.refreshTokenRevoked',
  },
  REFRESH_TOKEN_REUSED: {
    error: 'UNAUTHORIZED',
    errorCode: 'AUTH.SIGN_IN.REFRESH_TOKEN_REUSED',
    messageKey: 'errors.auth_sign_in.refreshTokenReused',
  },
} as const;

/** Canonical audit action names recorded in `public.audit_logs` (Rule 30). */
export const PUBLIC_AUTH_SIGN_IN_AUDIT_ACTION = 'AUTH.SIGN_IN.SESSION_CREATED';

export const PUBLIC_AUTH_SIGN_IN_AUDIT_ACTIONS = {
  SESSION_CREATED: 'AUTH.SIGN_IN.SESSION_CREATED',
  SESSION_REFRESHED: 'AUTH.SIGN_IN.SESSION_REFRESHED',
  SESSION_REVOKED: 'AUTH.SIGN_IN.SESSION_REVOKED',
  REFRESH_TOKEN_REUSED: 'AUTH.SIGN_IN.REFRESH_TOKEN_REUSED',
} as const;
