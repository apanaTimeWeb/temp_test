// RESPONSIBILITY: Complaint status, HTTP status, and structural skeleton constants owned by admin_communication / communication_complaints.

export const ADMIN_COMMUNICATION_COMPLAINT_STATUS = {
  OPEN: 'Open',
  IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved',
} as const;

export type AdminCommunicationComplaintStatus =
  | (typeof ADMIN_COMMUNICATION_COMPLAINT_STATUS)[keyof typeof ADMIN_COMMUNICATION_COMPLAINT_STATUS]
  | 'Unknown';

export const ADMIN_COMMUNICATION_COMPLAINTS_HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  REQUEST_TIMEOUT: 408,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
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
