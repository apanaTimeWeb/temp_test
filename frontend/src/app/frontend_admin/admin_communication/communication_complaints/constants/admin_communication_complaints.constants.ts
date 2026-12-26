// RESPONSIBILITY: Complaint status, HTTP status, and structural skeleton constants owned by admin_communication / communication_complaints.

import { StatusCodes } from 'http-status-codes';

export const ADMIN_COMMUNICATION_COMPLAINT_STATUS = {
  OPEN: 'Open',
  IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved',
} as const;

export type AdminCommunicationComplaintStatus =
  | (typeof ADMIN_COMMUNICATION_COMPLAINT_STATUS)[keyof typeof ADMIN_COMMUNICATION_COMPLAINT_STATUS]
  | 'Unknown';

export const ADMIN_COMMUNICATION_COMPLAINTS_HTTP_STATUS = {
  OK: StatusCodes.OK,
  CREATED: StatusCodes.CREATED,
  BAD_REQUEST: StatusCodes.BAD_REQUEST,
  UNAUTHORIZED: StatusCodes.UNAUTHORIZED,
  FORBIDDEN: StatusCodes.FORBIDDEN,
  NOT_FOUND: StatusCodes.NOT_FOUND,
  REQUEST_TIMEOUT: StatusCodes.REQUEST_TIMEOUT,
  CONFLICT: StatusCodes.CONFLICT,
  UNPROCESSABLE_ENTITY: StatusCodes.UNPROCESSABLE_ENTITY,
  TOO_MANY_REQUESTS: StatusCodes.TOO_MANY_REQUESTS,
  INTERNAL_SERVER_ERROR: StatusCodes.INTERNAL_SERVER_ERROR,
  GATEWAY_TIMEOUT: StatusCodes.GATEWAY_TIMEOUT,
} as const;

export const ADMIN_COMMUNICATION_COMPLAINTS_SKELETON_KPIS = [
  'complaints-skel-kpi-1',
  'complaints-skel-kpi-2',
  'complaints-skel-kpi-3',
  'complaints-skel-kpi-4',
] as const;

export const ADMIN_COMMUNICATION_COMPLAINTS_SKELETON_ROWS = [
  'complaints-skel-row-1',
  'complaints-skel-row-2',
  'complaints-skel-row-3',
  'complaints-skel-row-4',
  'complaints-skel-row-5',
] as const;

/** Maps source values onto UI statuses. Unknown values remain explicitly unknown. */
export function getAdminCommunicationComplaintStatus(status: string): AdminCommunicationComplaintStatus {
  const normalized = status.trim().toLowerCase().replace(/[\s_-]+/g, ' ');
  switch (normalized) {
    case 'open': return ADMIN_COMMUNICATION_COMPLAINT_STATUS.OPEN;
    case 'in progress': return ADMIN_COMMUNICATION_COMPLAINT_STATUS.IN_PROGRESS;
    case 'resolved': return ADMIN_COMMUNICATION_COMPLAINT_STATUS.RESOLVED;
    default: return 'Unknown';
  }
}
