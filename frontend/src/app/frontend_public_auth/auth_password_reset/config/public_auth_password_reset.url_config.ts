import { getPublicAuthRuntimeConfig } from '@/lib/env';

/** Internal UI routes owned by the password reset submodule. */
export const PUBLIC_AUTH_PASSWORD_RESET_ROUTES = {
  root: '/frontend_public_auth/auth_password_reset',
  resetPassword: '/auth/reset-password',
  login: '/auth/login',
  forgotPassword: '/auth/forgot-password',
} as const;

/** 1:1 paired backend API endpoint owned by PublicAuthPasswordResetCommandController (POST /auth/reset-password via rewrite /api/auth/:path*). */
export const PUBLIC_AUTH_PASSWORD_RESET_API = {
  resetPassword: getPublicAuthRuntimeConfig().NEXT_PUBLIC_AUTH_RESET_PASSWORD_PATH,
} as const;
