export const ADMIN_STAFF_PAYROLL_ROUTES = {
  INDEX: '/admin/admin_staff/staff_payroll',
} as const;

export const ADMIN_STAFF_PAYROLL_API = {
  LIST: '/api/v1/admin/staff_payroll',
  DISBURSE: '/api/v1/admin/staff_payroll/disburse',
  SLIP: (id: string) => `/api/v1/admin/staff_payroll/${encodeURIComponent(id)}/slip`,
  UPDATE_STATUS: (id: string) => `/api/v1/admin/staff_payroll/${encodeURIComponent(id)}/status`,
} as const;
