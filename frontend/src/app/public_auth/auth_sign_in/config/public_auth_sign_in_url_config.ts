import { getPublicAuthRuntimeConfig } from '@/lib/env';
import type { PublicAuthRole } from '@/app/public_auth/auth_sign_in/utils/PublicAuthSignInConstants';

/** Centralized runtime-configured login endpoint path (Rule 46). */
export const PUBLIC_AUTH_LOGIN_URL = getPublicAuthRuntimeConfig().NEXT_PUBLIC_AUTH_LOGIN_PATH;

/** Existing public links remain unchanged. The host rewrite table is documented in the domain integration guide. */
export const PUBLIC_AUTH_INTERNAL_URLS = {
  LOGIN: '/auth/login',
  SIGNUP: '/auth/signup',
  FORGOT_PASSWORD: '/auth/forgot-password',
} as const;

/** Existing post-login destinations are navigation context only, never authorization evidence. */
export const PUBLIC_AUTH_ROLE_REDIRECTS: Record<PublicAuthRole, string> = {
  superadmin: '/superadmin/superadmin_dashboard',
  admin: '/admin',
  manager: '/manager',
} as const;

/** Post-login forced password reset destination when `mustChangePassword` is true. */
export const PUBLIC_AUTH_FORCE_PASSWORD_RESET_REDIRECTS: Partial<Record<PublicAuthRole, string>> = {
  admin: '/admin/admin_settings/settings_profile?view=password&forcePasswordReset=1',
  manager: '/manager/manager_settings/settings_security?tab=password&forcePasswordReset=1',
} as const;
