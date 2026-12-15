import { getPublicAuthRuntimeConfig } from '@/lib/env';

/** Centralized runtime-configured password reset endpoint path (Rule 46). */
export const PUBLIC_AUTH_PASSWORD_RESET_API_PATH = getPublicAuthRuntimeConfig().NEXT_PUBLIC_AUTH_RESET_PASSWORD_PATH;
/** Existing public page paths are preserved verbatim. */
export const PUBLIC_AUTH_PASSWORD_RESET_URLS = { LOGIN: '/auth/login', FORGOT_PASSWORD: '/auth/forgot-password' } as const;
