import { getPublicAuthRuntimeConfig } from '@/lib/env';

/** Centralized runtime-configured signup endpoint path (Rule 46). */
export const PUBLIC_AUTH_REGISTRATION_API_PATH = getPublicAuthRuntimeConfig().NEXT_PUBLIC_AUTH_SIGNUP_PATH;
/** Post-registration users authenticate via login before portal entry. */
export const PUBLIC_AUTH_REGISTRATION_URLS = {
  SIGNUP: '/auth/signup',
  LOGIN: '/auth/login',
  POST_SUCCESS: '/auth/login?registered=1',
} as const;
