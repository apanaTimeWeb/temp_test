import { getPublicAuthRuntimeConfig } from '@/lib/env';

/** Internal UI routes owned by the account registration submodule. */
export const PUBLIC_AUTH_REGISTRATION_ROUTES = {
  root: '/frontend_public_auth/auth_account_registration',
  signup: '/auth/signup',
  login: '/auth/login',
  postSuccess: '/auth/login?registered=1',
} as const;

/** 1:1 paired backend API endpoint owned by PublicAuthAccountRegistrationCommandController (POST /auth/signup via rewrite /api/auth/:path*). */
export const PUBLIC_AUTH_REGISTRATION_API = {
  signup: getPublicAuthRuntimeConfig().NEXT_PUBLIC_AUTH_SIGNUP_PATH,
} as const;
