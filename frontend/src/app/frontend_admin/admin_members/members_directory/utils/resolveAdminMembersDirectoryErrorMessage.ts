// RESPONSIBILITY: Safely maps API, network, timeout, and unknown errors to localized user-facing fallback messages.
import { ADMIN_MEMBERS_DIRECTORY_HTTP_STATUS } from '@/app/frontend_admin/admin_members/members_directory/constants/admin_members_directory.constants';
import { ApiResponseError } from '@/lib/apiSchema';

type TranslatorFn = (key: string) => string;

const RAW_BACKEND_CODE_PATTERN = /^[A-Z0-9_.:-]+$/;

/**
 * Resolves a plain-text localized error message without leaking raw JS errors,
 * stack traces, or unlocalized backend exception keys.
 */
export function resolveAdminMembersDirectoryErrorMessage(
  error: unknown,
  t: TranslatorFn,
  fallbackKey = 'LOAD_FAILED',
): string {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return t('ERRORS_NETWORK');
  }
  if (error instanceof ApiResponseError) {
    const code = (error.errorCode ?? '').toUpperCase();
    if (code === 'QUOTA.LIMIT.EXCEEDED') return t('ERRORS_QUOTA_LIMIT_EXCEEDED');
    if (code === 'QUOTA.SUBSCRIPTION.SUSPENDED') return t('ERRORS_SUBSCRIPTION_SUSPENDED');
    if (code === 'QUOTA.SUBSCRIPTION.EXPIRED') return t('ERRORS_SUBSCRIPTION_EXPIRED');
    const status = error.statusCode;
    if (
      status === ADMIN_MEMBERS_DIRECTORY_HTTP_STATUS.REQUEST_TIMEOUT ||
      status === ADMIN_MEMBERS_DIRECTORY_HTTP_STATUS.GATEWAY_TIMEOUT
    ) {
      return t('ERRORS_TIMEOUT');
    }
    if (typeof status === 'number' && status >= ADMIN_MEMBERS_DIRECTORY_HTTP_STATUS.INTERNAL_SERVER_ERROR) {
      return t(fallbackKey);
    }
    const msg = error.message.trim();
    if (msg && !RAW_BACKEND_CODE_PATTERN.test(msg) && !/^Request failed with status \d+$/i.test(msg)) {
      return msg;
    }
    return t(fallbackKey);
  }
  if (error instanceof Error) {
    const lower = error.message.toLowerCase();
    if (lower.includes('timeout') || lower.includes('timed out') || error.name === 'AbortError') {
      return t('ERRORS_TIMEOUT');
    }
    if (lower.includes('failed to fetch') || lower.includes('network')) {
      return t('ERRORS_NETWORK');
    }
  }
  return t(fallbackKey);
}
