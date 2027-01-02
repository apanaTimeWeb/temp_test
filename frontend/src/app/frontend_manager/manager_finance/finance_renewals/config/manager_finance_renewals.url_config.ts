/** Canonical route configuration owned by manager finance renewals. */
const ROOT = '/frontend_manager/manager_finance/finance_renewals' as const;

export const MANAGER_FINANCE_RENEWALS_ROUTES = {
  root: ROOT,
  RENEWALS: `${ROOT}?${new URLSearchParams({ view: 'renewals' }).toString()}`,
} as const;

export const MANAGER_FINANCE_RENEWALS_API = {
  LIST: '/api/v1/manager/finance/renewals' as const,
  SHIFTS: '/api/v1/manager/finance/renewals/shifts' as const,
  RENEW: (id: string) => `/api/v1/manager/finance/renewals/${encodeURIComponent(id)}/renew` as const,
  SEND_REMINDER: (id: string) => `/api/v1/manager/finance/renewals/${encodeURIComponent(id)}/reminder` as const,
  RELEASE_SEAT: (id: string) => `/api/v1/manager/finance/renewals/${encodeURIComponent(id)}/release-seat` as const,
  AUTO_RELEASE_SEATS: '/api/v1/manager/finance/renewals/release-seats/auto' as const,
  EXPORT_CSV: '/api/v1/manager/finance/renewals/export-csv' as const,
  IMPORT_CSV: '/api/v1/manager/finance/renewals/import-csv' as const,
  BULK_NOTIFY: '/api/v1/manager/finance/renewals/bulk-notify' as const,
  LINKED_FINE: (fineId: string) => `/api/v1/manager/finance/renewals/linked-fine/${encodeURIComponent(fineId)}` as const,
  PLANS: '/api/v1/manager/finance/renewals/plans' as const,
} as const;
