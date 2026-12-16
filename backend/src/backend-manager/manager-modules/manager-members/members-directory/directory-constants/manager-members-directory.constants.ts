// RESPONSIBILITY: Constants, events, and error codes for manager members directory.
// FLOW: ManagerMembersDirectoryCommandController | ManagerMembersDirectoryListQueryDto | ManagerMembersDirectoryQueryController | ManagerMembersDirectoryValidationException -> manager-members-directory.constants.ts

export const MANAGER_MEMBERS_DIRECTORY_RATE_TIERS = {
  READ: 'MANAGER_MEMBERS_READ',
  WRITE: 'MANAGER_MEMBERS_WRITE',
} as const;

export const MANAGER_MEMBERS_DIRECTORY_STATUSES = [
  'ACTIVE',
  'EXPIRED',
  'SUSPENDED',
  'BLOCKED',
  'PENDING',
  'ON_LEAVE',
] as const;

export const MANAGER_MEMBERS_DIRECTORY_EVENTS = {
  STATUS_UPDATED: 'manager.members.directory.status_updated',
  PROFILE_UPDATED: 'manager.members.directory.profile_updated',
  GRADUATED: 'manager.members.directory.graduated',
} as const;

export const MANAGER_MEMBERS_DIRECTORY_ERRORS = {
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER_MEMBERS_DIR_VALIDATION_FAILED',
    messageKey: 'MANAGER.MEMBERS_DIR.VALIDATION_FAILED',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'MANAGER_MEMBERS_DIR_NOT_FOUND',
    messageKey: 'MANAGER.MEMBERS_DIR.NOT_FOUND',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER_MEMBERS_DIR_DB_UNAVAILABLE',
    messageKey: 'MANAGER.MEMBERS_DIR.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER_MEMBERS_DIR_TX_FAILED',
    messageKey: 'MANAGER.MEMBERS_DIR.TRANSACTION_FAILED',
  },
} as const;
