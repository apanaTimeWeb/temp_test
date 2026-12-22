// RESPONSIBILITY: Constants, format allowlist, Rule 50 events, messages, and error codes for finance auto-suspend.
// FLOW: dto | controllers | exceptions | service | repositories -> admin-finance-auto-suspend.constants.ts

export const ADMIN_FINANCE_AUTO_SUSPEND_RATE_TIER = 'ADMIN_STANDARD' as const;

export const ADMIN_FINANCE_AUTO_SUSPEND_FORMAT_VALUES = ['json', 'rag'] as const;

export const ADMIN_FINANCE_AUTO_SUSPEND_UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const ADMIN_FINANCE_AUTO_SUSPEND_DEFAULT_TIMEZONE = 'Asia/Kolkata' as const;

export const ADMIN_FINANCE_AUTO_SUSPEND_DEFAULT_CURRENCY = 'INR' as const;

export const ADMIN_FINANCE_AUTO_SUSPEND_EVENT_SCHEMA_VERSION = 1 as const;

export const ADMIN_FINANCE_AUTO_SUSPEND_EVENTS = {
  RULE_UPDATED: 'FINANCE.AUTO_SUSPEND.RULE_UPDATED',
  EXECUTED: 'FINANCE.AUTO_SUSPEND.EXECUTED',
  MEMBER_RESTORED: 'FINANCE.AUTO_SUSPEND.MEMBER_RESTORED',
} as const;

export const ADMIN_FINANCE_AUTO_SUSPEND_MESSAGES = {
  RULES_LISTED: 'ADMIN.AUTO_SUSPEND_RULES_LISTED',
  RULE_UPDATED: 'ADMIN.AUTO_SUSPEND_RULE_UPDATED',
  EXECUTED: 'ADMIN.AUTO_SUSPEND_EXECUTED',
  MEMBERS_LISTED: 'ADMIN.AUTO_SUSPEND_MEMBERS_LISTED',
  MEMBER_RESTORED: 'ADMIN.AUTO_SUSPEND_MEMBER_RESTORED',
} as const;

export const ADMIN_FINANCE_AUTO_SUSPEND_ERRORS = {
  UNAUTHORIZED: { error: 'UNAUTHORIZED', errorCode: 'ADMIN.FINANCE_AUTO_SUSPEND.UNAUTHORIZED', messageKey: 'errors.admin_finance_auto_suspend.unauthorized' },
  VALIDATION_FAILED: { error: 'VALIDATION_ERROR', errorCode: 'VALIDATION.DTO.FAILED', messageKey: 'errors.admin_finance_auto_suspend.validationFailed' },
  NOT_FOUND: { error: 'NOT_FOUND', errorCode: 'ADMIN.FINANCE_AUTO_SUSPEND.NOT_FOUND', messageKey: 'errors.admin_finance_auto_suspend.notFound' },
  CONFLICT: { error: 'CONFLICT', errorCode: 'ADMIN.FINANCE_AUTO_SUSPEND.CONFLICT', messageKey: 'errors.admin_finance_auto_suspend.conflict' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN.FINANCE_AUTO_SUSPEND.DATABASE_UNAVAILABLE', messageKey: 'errors.admin_finance_auto_suspend.databaseUnavailable' },
  TRANSACTION_FAILED: { error: 'INTERNAL_ERROR', errorCode: 'ADMIN.FINANCE_AUTO_SUSPEND.TRANSACTION_FAILED', messageKey: 'errors.admin_finance_auto_suspend.transactionFailed' },
} as const;
