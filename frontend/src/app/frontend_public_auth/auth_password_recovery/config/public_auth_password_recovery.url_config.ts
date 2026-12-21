import { getPublicAuthRuntimeConfig } from '@/lib/env';

/** Internal UI routes owned by the password recovery submodule. */
export const PUBLIC_AUTH_PASSWORD_RECOVERY_ROUTES = {
  root: '/frontend_public_auth/auth_password_recovery',
  forgotPassword: '/auth/forgot-password',
  login: '/auth/login',
  resetPassword: '/auth/reset-password',
} as const;

/** 1:1 paired backend API endpoint owned by PublicAuthPasswordRecoveryCommandController (POST /auth/forgot-password via rewrite /api/auth/:path*). */
export const PUBLIC_AUTH_PASSWORD_RECOVERY_API = {
  forgotPassword: getPublicAuthRuntimeConfig().NEXT_PUBLIC_AUTH_FORGOT_PASSWORD_PATH,
} as const;
