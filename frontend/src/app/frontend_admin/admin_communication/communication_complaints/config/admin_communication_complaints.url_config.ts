

/**
 * Canonical UI/API contract for admin_communication_complaints.
 * UI routes are source-verified; API operations remain explicitly unverified unless stated below.
 */
export const ADMIN_COMMUNICATION_COMPLAINTS_ROUTES = {
  ROOT: '/admin/admin_communication/communication_complaints',
} as const;

export const ADMIN_COMMUNICATION_COMPLAINTS_API = {
  /** Verified backend endpoints for admin complaints. */
  COMPLAINTS: '/api/v1/admin/communication/complaints',
  STATUS: (id: string) => `/api/v1/admin/communication/complaints/${encodeURIComponent(id)}/status`,
} as const;
