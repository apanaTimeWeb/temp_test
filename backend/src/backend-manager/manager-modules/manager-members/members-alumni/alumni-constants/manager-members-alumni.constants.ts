// RESPONSIBILITY: Constants, live PG enums, registered events, limits, and dotted Rule 64 keys for alumni.
// FLOW: controllers | services | repositories | exceptions -> manager-members-alumni.constants.ts

export const MANAGER_MEMBERS_ALUMNI_RATE_TIERS = Object.freeze({
  READ: 'MANAGER_MEMBERS_READ',
  WRITE: 'MANAGER_MEMBERS_WRITE',
});

// Matches live PG manager_alumni_records enums.
export const MANAGER_ALUMNI_CURRENT_STATUSES = ['CLEARED_EXAM', 'EMPLOYED', 'HIGHER_STUDIES', 'OTHER'] as const;
export type ManagerAlumniStatusValue = (typeof MANAGER_ALUMNI_CURRENT_STATUSES)[number];

export const MANAGER_ALUMNI_DEPOSIT_STATUSES = ['HELD', 'SETTLED', 'REFUNDED', 'NONE'] as const;
export type ManagerAlumniDepositStatusValue = (typeof MANAGER_ALUMNI_DEPOSIT_STATUSES)[number];

export const MANAGER_MEMBERS_ALUMNI_LIMITS = Object.freeze({
  LIST_LIMIT_MAX: 100,
  ACTIVE_MEMBERS_LIMIT: 200,
  SEARCH_MAX: 100,
  DURATION_MAX: 64,
  EXAM_MAX: 120,
  DESIGNATION_MAX: 160,
  TESTIMONIAL_MAX: 1000,
  MAX_DEPOSIT_MINOR: 1000000000,
});

// Registered in src/core/event-registry.constants.ts (lines 158, 163, 230).
export const MANAGER_MEMBERS_ALUMNI_EVENTS = Object.freeze({
  MEMBER_UPDATED: 'ADMIN.MEMBERS_DIRECTORY.UPDATED',
  LOCKER_UPDATED: 'ADMIN.LOCKERS_MATRIX.UPDATED',
  DEPOSIT_SETTLED: 'FINANCE.SECURITY_DEPOSIT.SETTLED',
});

export const MANAGER_MEMBERS_ALUMNI_MESSAGES = Object.freeze({
  ALUMNI_LISTED: 'MANAGER.ALUMNI.LISTED',
  ACTIVE_MEMBERS_LISTED: 'MANAGER.ALUMNI.ACTIVE_MEMBERS_LISTED',
  ALUMNI_RECORDED: 'MANAGER.ALUMNI.RECORDED',
  ALUMNI_DELETED: 'MANAGER.ALUMNI.DELETED',
});

export const MANAGER_MEMBERS_ALUMNI_ERRORS = Object.freeze({
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER.ALUMNI.VALIDATION_FAILED',
    messageKey: 'MANAGER.ALUMNI.VALIDATION_FAILED',
  },
  FORBIDDEN: {
    error: 'FORBIDDEN',
    errorCode: 'MANAGER.ALUMNI.FORBIDDEN',
    messageKey: 'MANAGER.ALUMNI.FORBIDDEN',
  },
  CONFLICT: {
    error: 'CONFLICT',
    errorCode: 'MANAGER.ALUMNI.CONFLICT',
    messageKey: 'MANAGER.ALUMNI.CONFLICT',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'MANAGER.ALUMNI.NOT_FOUND',
    messageKey: 'MANAGER.ALUMNI.NOT_FOUND',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER.ALUMNI.DATABASE_UNAVAILABLE',
    messageKey: 'MANAGER.ALUMNI.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER.ALUMNI.TRANSACTION_FAILED',
    messageKey: 'MANAGER.ALUMNI.TRANSACTION_FAILED',
  },
});
