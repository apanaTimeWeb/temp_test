// RESPONSIBILITY: Constants, PG-aligned enums, legacy aliases, registered events, and Rule 64 error codes for manager complaints.
// FLOW: controllers | dto | exceptions | repositories | services -> manager-communication-complaints.constants.ts

export const MANAGER_COMPLAINTS_RATE_TIERS = {
  READ: 'MANAGER_COMMUNICATION_READ',
  WRITE: 'MANAGER_COMMUNICATION_WRITE',
} as const;

export const MANAGER_COMPLAINTS_DEFAULT_TIMEZONE = 'Asia/Kolkata';
export const MANAGER_COMPLAINTS_DEFAULT_CATEGORY = 'General';
export const MANAGER_COMPLAINTS_OUTBOX_SCHEMA_VERSION = 1;
export const MANAGER_COMPLAINTS_SUBJECT_MAX = 160;

export enum ManagerComplaintDbStatus {
  OPEN = 'OPEN',
  IN_PROGRESS = 'IN_PROGRESS',
  RESOLVED = 'RESOLVED',
}

export enum ManagerComplaintDbPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  URGENT = 'URGENT',
}

export const MANAGER_COMPLAINT_STATUSES = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'ESCALATED'] as const;
export type ManagerComplaintStatusInput = (typeof MANAGER_COMPLAINT_STATUSES)[number];

export const MANAGER_COMPLAINT_PRIORITIES = ['LOW', 'MEDIUM', 'NORMAL', 'HIGH', 'URGENT'] as const;
export type ManagerComplaintPriorityInput = (typeof MANAGER_COMPLAINT_PRIORITIES)[number];

export const MANAGER_COMPLAINT_PRIORITY_TO_DB: Readonly<Record<ManagerComplaintPriorityInput, ManagerComplaintDbPriority>> = {
  LOW: ManagerComplaintDbPriority.LOW,
  MEDIUM: ManagerComplaintDbPriority.MEDIUM,
  NORMAL: ManagerComplaintDbPriority.MEDIUM,
  HIGH: ManagerComplaintDbPriority.HIGH,
  URGENT: ManagerComplaintDbPriority.URGENT,
};

export const MANAGER_COMPLAINTS_EVENTS = {
  SUBMITTED: 'COMMUNICATION.COMPLAINT.SUBMITTED',
  STATUS_UPDATED: 'COMMUNICATION.COMPLAINT.STATUS_UPDATED',
} as const;

export const MANAGER_COMPLAINTS_MESSAGES = {
  LISTED: 'Complaints loaded successfully.',
  KPIS_RETRIEVED: 'Complaint KPIs loaded successfully.',
  MEMBER_OPTIONS_LISTED: 'Member options loaded successfully.',
  CREATED: 'Complaint submitted successfully.',
  UPDATED: 'Complaint status updated successfully.',
} as const;

export const MANAGER_COMPLAINTS_ERRORS = {
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'COMMUNICATION.COMPLAINT.VALIDATION_FAILED',
    message: 'Invalid complaint request parameters.',
  },
  FORBIDDEN: {
    error: 'FORBIDDEN',
    errorCode: 'COMMUNICATION.COMPLAINT.FORBIDDEN',
    message: 'You do not have permission to access this branch complaints.',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'COMMUNICATION.COMPLAINT.NOT_FOUND',
    message: 'Complaint, branch, or member was not found in tenant/branch scope.',
  },
  CONFLICT: {
    error: 'CONFLICT',
    errorCode: 'COMMUNICATION.COMPLAINT.CONFLICT',
    message: 'A conflicting complaint record occurred.',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'COMMUNICATION.COMPLAINT.DATABASE_UNAVAILABLE',
    message: 'Database service is temporarily unavailable.',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'COMMUNICATION.COMPLAINT.TRANSACTION_FAILED',
    message: 'Unable to process complaint request right now.',
  },
} as const;
