/** PublicAuth-owned, non-secret UI configuration. Credentials and OTPs must never live here. */
export const PUBLIC_AUTH_ROLE_IDS = ['superadmin', 'admin', 'manager'] as const;

/** Literal union of the approved role selector IDs (navigation context only, never authorization). */
export type PublicAuthRole = (typeof PUBLIC_AUTH_ROLE_IDS)[number];

/** Existing post-login destinations are navigation context only; server RBAC remains authoritative. */
export const PUBLIC_AUTH_ROLE_REDIRECTS: Readonly<Record<PublicAuthRole, string>> = {
  superadmin: '/superadmin/superadmin_dashboard',
  admin: '/admin',
  manager: '/manager',
} as const;

/** Post-login forced password reset destination when `mustChangePassword` is true. */
export const PUBLIC_AUTH_FORCE_PASSWORD_RESET_REDIRECTS: Readonly<Partial<Record<PublicAuthRole, string>>> = {
  admin: '/admin/admin_settings/settings_profile?view=password&forcePasswordReset=1',
  manager: '/manager/manager_settings/settings_security?tab=password&forcePasswordReset=1',
} as const;

/** Post-login forced 2FA enrollment destination when `mfaEnrollmentRequired` is true. */
export const PUBLIC_AUTH_FORCE_MFA_ENROLLMENT_REDIRECTS: Readonly<Partial<Record<PublicAuthRole, string>>> = {
  admin: '/admin/admin_settings/settings_security?view=login-security&forceMfaEnroll=1',
  manager: '/manager/manager_settings/settings_security?tab=2fa&forceMfaEnroll=1',
} as const;

/** Approved WhatsApp enquiry link preserved from original source. */
export const PUBLIC_AUTH_WHATSAPP_ENQUIRY_URL =
  'https://wa.me/?text=Hello%20LibraryOS%2C%20I%20would%20like%20to%20enquire%20about%20LibraryOS%20Multi-Branch%20Study%20Library%20Management%20System.';
