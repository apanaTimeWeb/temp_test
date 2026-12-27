/** Canonical route and API contract for the manager members directory. */
export const MANAGER_MEMBERS_DIRECTORY_ROUTES = {
  root: '/frontend_manager/manager_members/members_directory',
  newAdmission: '/frontend_manager/manager_members/members_new_admission',
  membershipRenewal: '/frontend_manager/manager_finance/finance_renewals',
  memberDocuments: '/frontend_manager/manager_members/members_new_admission',
  collectFee: '/frontend_manager/manager_finance/finance_collect_fee',
  securityDeposits: '/frontend_manager/manager_finance/finance_security_deposits',
  attendanceDaily: '/frontend_manager/manager_attendance/attendance_daily',
} as const;

export const MANAGER_MEMBERS_DIRECTORY_API = {
  LIST: '/api/v1/manager/members/directory' as const,
  OPTIONS: '/api/v1/manager/members/directory/edit-options' as const,
  DETAIL: (id: string) => `/api/v1/manager/members/directory/${encodeURIComponent(id)}` as const,
  UPDATE_STATUS: (id: string) => `/api/v1/manager/members/directory/${encodeURIComponent(id)}/status` as const,
  GRADUATE: (id: string) => `/api/v1/manager/members/directory/${encodeURIComponent(id)}/graduate` as const,
  EXPORT_CSV: '/api/v1/manager/members/directory/export-csv' as const,
} as const;
