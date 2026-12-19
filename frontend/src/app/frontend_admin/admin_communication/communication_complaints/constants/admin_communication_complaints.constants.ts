// RESPONSIBILITY: Complaint status constants and normalizer owned by admin_communication / communication_complaints.

export const ADMIN_COMMUNICATION_COMPLAINT_STATUS = {
  OPEN: 'Open',
  IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved',
} as const;

export type AdminCommunicationComplaintStatus =
  | (typeof ADMIN_COMMUNICATION_COMPLAINT_STATUS)[keyof typeof ADMIN_COMMUNICATION_COMPLAINT_STATUS]
  | 'Unknown';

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
