/** Canonical route/API contract for manager communication complaints. */
const ROOT = '/frontend_manager/manager_communication/communication_complaints' as const;

export const MANAGER_COMMUNICATION_COMPLAINTS_ROUTES = {
  root: ROOT,
  LIST: ROOT,
} as const;

/** Existing source-backed relative endpoint; no write endpoint is declared here. */
export const MANAGER_COMMUNICATION_COMPLAINTS_API = {
  LIST: '/api/v1/manager/communication/complaints',
  CREATE: '/api/v1/manager/communication/complaints',
  UPDATE_STATUS: (id: string) => `/api/v1/manager/communication/complaints/${encodeURIComponent(id)}/status`,
  MEMBERS_DIRECTORY: '/api/v1/manager/communication/complaints/member-options',
} as const;

export const MANAGER_COMMUNICATION_COMPLAINTS_URL = MANAGER_COMMUNICATION_COMPLAINTS_API.LIST;
