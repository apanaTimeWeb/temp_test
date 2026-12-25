/** Canonical routes and source-observed API paths owned by the notification-center module. */
export const ADMIN_COMMUNICATION_NOTIFICATION_CENTER_ROUTES = {
  ROOT: '/admin/admin_communication/communication_notification_center',
  DASHBOARD_OVERVIEW: '/admin/admin_dashboard/dashboard_overview',
  COMPLAINTS: '/admin/admin_communication/communication_complaints',
  NOTICES: '/admin/admin_communication/communication_notices',
  WHATSAPP_LOGS: '/admin/admin_communication/communication_whatsapp_logs',
  WHATSAPP_TEMPLATES: '/admin/admin_communication/communication_whatsapp_templates',
  REPORTS: '/admin/admin_dashboard/dashboard_reports',
  CRM_ENQUIRIES: '/admin/admin_members/members_enquiries?view=enquiries',
  FINANCE_RENEWALS: '/admin/admin_finance/finance_payments',
  FINANCE_PAYMENT_PROMISES: '/admin/admin_finance/finance_payments',
  FINANCE_LATE_FEES: '/admin/admin_finance/finance_payments',
  SEAT_MAINTENANCE: '/admin/admin_seats/seats_management',
} as const;

export const ADMIN_COMMUNICATION_NOTIFICATION_CENTER_API = {
  LIST: '/api/v1/admin/communication/notifications',
  MARK_ALL_READ: '/api/v1/admin/communication/notifications/mark-all-read',
  MARK_READ: (id: string) => `/api/v1/admin/communication/notifications/${encodeURIComponent(id)}/read`,
  MARK_UNREAD: (id: string) => `/api/v1/admin/communication/notifications/${encodeURIComponent(id)}/unread`,
  DISMISS: (id: string) => `/api/v1/admin/communication/notifications/${encodeURIComponent(id)}`,
} as const;
