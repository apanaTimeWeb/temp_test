// RESPONSIBILITY: Constants, enums, events, and error codes for member complaints.
// FLOW: AdminCommunicationComplaintCreateDto | AdminCommunicationComplaintsCommandController | AdminCommunicationComplaintsQueryController | AdminCommunicationComplaintsValidationException -> admin-communication-complaints.constants.ts

export const ADMIN_COMMUNICATION_COMPLAINTS_RATE_TIER = 'ADMIN_COMM_STANDARD' as const;

export const ADMIN_COMPLAINT_STATUS_VALUES = ['OPEN', 'IN_PROGRESS', 'RESOLVED'] as const;
export const ADMIN_COMPLAINT_PRIORITY_VALUES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const;

export const ADMIN_COMMUNICATION_COMPLAINTS_EVENTS = {
  SUBMITTED: 'admin.communication.complaint.submitted',
  STATUS_UPDATED: 'admin.communication.complaint.status_updated',
} as const;

export const ADMIN_COMMUNICATION_COMPLAINTS_ERRORS = {
  VALIDATION_FAILED: { error: 'BAD_REQUEST', errorCode: 'ADMIN_COMPLAINTS_VALIDATION_FAILED', messageKey: 'ADMIN.COMPLAINTS.VALIDATION_FAILED' },
  NOT_FOUND: { error: 'NOT_FOUND', errorCode: 'ADMIN_COMPLAINTS_NOT_FOUND', messageKey: 'ADMIN.COMPLAINTS.NOT_FOUND' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN_COMPLAINTS_DB_UNAVAILABLE', messageKey: 'ADMIN.COMPLAINTS.DATABASE_UNAVAILABLE' },
  TRANSACTION_FAILED: { error: 'INTERNAL_SERVER_ERROR', errorCode: 'ADMIN_COMPLAINTS_TX_FAILED', messageKey: 'ADMIN.COMPLAINTS.TRANSACTION_FAILED' },
} as const;
