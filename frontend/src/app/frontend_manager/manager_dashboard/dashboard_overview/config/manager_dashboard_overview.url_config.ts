/** Canonical route contract for the manager dashboard overview. */
const ROOT = '/frontend_manager/manager_dashboard/dashboard_overview' as const;

export const MANAGER_DASHBOARD_OVERVIEW_ROUTES = {
  root: ROOT,
  DASHBOARD: ROOT,
  REPORTS: '/frontend_manager/manager_dashboard/dashboard_reports',
  STUDENTS: '/frontend_manager/manager_members/members_directory',
  NEW_ADMISSION: '/frontend_manager/manager_members/members_new_admission',
  CRM_ENQUIRIES: '/frontend_manager/manager_members/members_enquiries',
  FINANCE_COLLECT_FEE: '/frontend_manager/manager_finance/finance_collect_fee',
  FINANCE_PAYMENT_PROMISES: '/frontend_manager/manager_finance/finance_payment_promises',
  FINANCE_RENEWALS: '/frontend_manager/manager_finance/finance_renewals',
  COMMUNICATION_COMPLAINTS: '/frontend_manager/manager_communication/communication_complaints',
  ENGAGEMENT_ATTENDANCE: '/frontend_manager/manager_attendance/attendance_daily',
  ENGAGEMENT_ABSENTEE_REPORT: '/frontend_manager/manager_attendance/attendance_absentee_report',
  ENGAGEMENT_QR_SCANNER: '/frontend_manager/manager_attendance/attendance_qr_scanner',
  ACCOUNTS_DAILY_SETTLEMENT: '/frontend_manager/manager_accounts_assets/accounts_daily_settlement',
  SEATS_MATRIX: '/frontend_manager/manager_seats_shifts_lockers/seats_matrix',
} as const;

export const MANAGER_DASHBOARD_OVERVIEW_API = {
  OVERVIEW: '/api/v1/manager/dashboard/overview' as const,
  KPIS: '/api/v1/manager/dashboard/kpis' as const,
  RECENT_ACTIVITY: '/api/v1/manager/dashboard/recent-activity' as const,
  OCCUPANCY: '/api/v1/manager/dashboard/occupancy-summary' as const,
  QUICK_STATS: '/api/v1/manager/dashboard/quick-stats' as const,
} as const;
