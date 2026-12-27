export const ADMIN_STAFF_PAYROLL_ROUTES = {
  INDEX: '/admin/admin_staff/staff_payroll',
} as const;

export const ADMIN_STAFF_PAYROLL_API = {
  LIST: '/api/v1/admin/staff_payroll',
  STAFF_OPTIONS: '/api/v1/admin/staff_payroll/staff-options',
  AUTO_GENERATE: '/api/v1/admin/staff_payroll/auto-generate',
  DISBURSE: '/api/v1/admin/staff_payroll/disburse',
  UPDATE: (id: string) => `/api/v1/admin/staff_payroll/${encodeURIComponent(id)}`,
  SLIP: (id: string) => `/api/v1/admin/staff_payroll/${encodeURIComponent(id)}/slip`,
  UPDATE_STATUS: (id: string) => `/api/v1/admin/staff_payroll/${encodeURIComponent(id)}/status`,
} as const;
