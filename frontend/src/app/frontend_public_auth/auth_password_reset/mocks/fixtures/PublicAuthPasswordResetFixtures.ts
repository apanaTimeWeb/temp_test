import type { PublicAuthPasswordResetRequest } from '@/app/frontend_public_auth/auth_password_reset/types/public_auth_password_reset.types';

/** Synthetic component-test values only; never a real challenge and never auto-submitted. */
export const PUBLIC_AUTH_PASSWORD_RESET_DEMO: PublicAuthPasswordResetRequest & { confirmPassword: string } = {
  identity: 'qa@library.test',
  otp: '123456',
  newPassword: 'SyntheticPassword1',
  confirmPassword: 'SyntheticPassword1',
};
