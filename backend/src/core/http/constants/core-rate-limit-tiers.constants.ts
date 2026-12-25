// RESPONSIBILITY: Declarative, opt-in rate-limit tier registry mapping route metadata names to core 'read' | 'write' buckets.
// FLOW: @SetMetadata('rateLimitTier', ...) -> CORE_RATE_LIMIT_TIER_MAP -> resolveCoreRateLimitTier() -> CorePlatformRateLimitService

export type CoreRateLimitBucket = 'read' | 'write';

/**
 * Maps declarative `@SetMetadata('rateLimitTier', ...)` labels across roles to
 * `CorePlatformRateLimitService` buckets without activating a global guard.
 */
export const CORE_RATE_LIMIT_TIER_MAP = Object.freeze({
  ADMIN_STANDARD: 'write',
  ADMIN_ASSETS_STANDARD: 'write',
  ADMIN_COMM_STANDARD: 'write',
  ADMIN_STAFF_STANDARD: 'write',
  ADMIN_STAFF_PAYROLL: 'write',
  ADMIN_DASHBOARD_READ: 'read',
  ADMIN_FINANCE_REPORT_READ: 'read',
  MANAGER_ACCOUNTING_READ: 'read',
  MANAGER_ACCOUNTING_WRITE: 'write',
  MANAGER_ACCOUNTING_EXPORT: 'read',
  MANAGER_ASSETS_READ: 'read',
  MANAGER_ASSETS_WRITE: 'write',
  MANAGER_ASSETS_EXPORT: 'read',
  MANAGER_ATTENDANCE_READ: 'read',
  MANAGER_ATTENDANCE_WRITE: 'write',
  MANAGER_ATTENDANCE_EXPORT: 'read',
  MANAGER_COMMUNICATION_READ: 'read',
  MANAGER_COMMUNICATION_WRITE: 'write',
  MANAGER_DASHBOARD_READ: 'read',
  MANAGER_FINANCE_READ: 'read',
  MANAGER_FINANCE_WRITE: 'write',
  MANAGER_LOCKERS_READ: 'read',
  MANAGER_LOCKERS_WRITE: 'write',
  MANAGER_MEMBERS_READ: 'read',
  MANAGER_MEMBERS_WRITE: 'write',
  MANAGER_SEATS_READ: 'read',
  MANAGER_SEATS_WRITE: 'write',
  MANAGER_SETTINGS_READ: 'read',
  MANAGER_SETTINGS_WRITE: 'write',
  PUBLIC_AUTH_STRICT: 'write',
} as const satisfies Readonly<Record<string, CoreRateLimitBucket>>);

export type CoreRateLimitTierName = keyof typeof CORE_RATE_LIMIT_TIER_MAP;

/** Checks whether a metadata tier label is registered in `CORE_RATE_LIMIT_TIER_MAP`. */
export function isRegisteredCoreRateLimitTier(metadataTier: unknown): metadataTier is CoreRateLimitTierName {
  return typeof metadataTier === 'string' && Object.hasOwn(CORE_RATE_LIMIT_TIER_MAP, metadataTier);
}

/**
 * Resolves a declarative `@SetMetadata('rateLimitTier', ...)` value to a core bucket.
 * Unknown, missing, or prototype-key values fail safely to `fallback` (default `'write'`).
 */
export function resolveCoreRateLimitTier(
  metadataTier: unknown,
  fallback: CoreRateLimitBucket = 'write',
): CoreRateLimitBucket {
  if (isRegisteredCoreRateLimitTier(metadataTier)) {
    return CORE_RATE_LIMIT_TIER_MAP[metadataTier];
  }
  return fallback;
}
