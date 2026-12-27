export const MANAGER_SETTINGS_SECURITY_ROUTES = {
  root: '/frontend_manager/manager_settings/settings_security',
  password: '/frontend_manager/manager_settings/settings_security?tab=password',
  twoFactor: '/frontend_manager/manager_settings/settings_security?tab=2fa',
  sessions: '/frontend_manager/manager_settings/settings_security?tab=sessions',
  history: '/frontend_manager/manager_settings/settings_security?tab=history',
  DASHBOARD: '/frontend_manager/manager_dashboard/dashboard_overview',
} as const;

export const MANAGER_SETTINGS_SECURITY_API = {
  SECURITY: '/api/v1/manager/settings/security',
  PASSWORD: '/api/v1/manager/settings/security/password',
  MFA_SETUP: '/api/v1/manager/settings/security/mfa/setup',
  MFA_VERIFY: '/api/v1/manager/settings/security/mfa/verify',
  MFA_DISABLE: '/api/v1/manager/settings/security/mfa/disable',
  REVOKE_SESSION: (sessionId: string) =>
    `/api/v1/manager/settings/security/sessions/${encodeURIComponent(sessionId)}`,
  REVOKE_OTHER_SESSIONS: '/api/v1/manager/settings/security/sessions/revoke-others',
} as const;

export type ManagerSettingsSecurityRouteKey = keyof typeof MANAGER_SETTINGS_SECURITY_ROUTES;
