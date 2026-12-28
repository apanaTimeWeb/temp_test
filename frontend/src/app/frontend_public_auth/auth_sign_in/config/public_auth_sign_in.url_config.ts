import { getPublicAuthRuntimeConfig } from '@/lib/env';

/** Internal UI routes owned by the sign-in submodule. */
export const PUBLIC_AUTH_SIGN_IN_ROUTES = {
  root: '/frontend_public_auth/auth_sign_in',
  login: '/auth/login',
  signup: '/auth/signup',
  forgotPassword: '/auth/forgot-password',
} as const;

/** 1:1 paired backend API endpoints owned by PublicAuthSignInCommandController (POST /auth/* via rewrite /api/auth/:path*). */
export const PUBLIC_AUTH_SIGN_IN_API = {
  login: getPublicAuthRuntimeConfig().NEXT_PUBLIC_AUTH_LOGIN_PATH,
  mfaVerify: '/api/auth/mfa/verify',
} as const;
