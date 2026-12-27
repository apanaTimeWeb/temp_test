/** Canonical route and API contract for manager communication complaints. */
const ROOT = '/frontend_manager/manager_communication/communication_complaints' as const;

export const MANAGER_COMMUNICATION_COMPLAINTS_ROUTES = {
  root: ROOT,
  LIST: ROOT,
} as const;

export const MANAGER_COMMUNICATION_COMPLAINTS_API = {
  LIST: '/api/v1/manager/communication/complaints' as const,
  KPIS: '/api/v1/manager/communication/complaints/kpis' as const,
  CREATE: '/api/v1/manager/communication/complaints' as const,
  UPDATE_STATUS: (id: string) =>
    `/api/v1/manager/communication/complaints/${encodeURIComponent(id)}/status` as const,
  CONTACT: (id: string) =>
    `/api/v1/manager/communication/complaints/${encodeURIComponent(id)}/contact` as const,
  MEMBERS_DIRECTORY: '/api/v1/manager/communication/complaints/member-options' as const,
} as const;
