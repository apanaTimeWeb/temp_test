// RESPONSIBILITY: Safely maps API, network, timeout, and unknown errors to localized user-facing fallback messages.
import { ADMIN_MEMBERS_BLACKLIST_HTTP_STATUS } from '@/app/frontend_admin/admin_members/members_blacklist/constants/admin_members_blacklist.constants';
import { ApiResponseError } from '@/lib/apiSchema';

type TranslatorFn = (key: string) => string;

const UNSAFE_MESSAGE_PATTERN =
  /(?:sql|prisma|typeorm|postgres|pg_|queryfailed|constraint|relation|column|database|detail:|hint:|syntax|stack|traceback|econn|enotfound|connection refused|typeerror|referenceerror|cannot read|undefined is not|fetch failed|networkerror|exception|internal server error|bad gateway|gateway timeout|service unavailable)/i;

const RAW_BACKEND_CODE_PATTERN = /^[A-Z0-9_.:-]{4,}$/;

/**
 * Resolves a plain-text localized error message without leaking raw JS errors,
 * stack traces, or unlocalized backend exception keys.
 */
export function resolveAdminMembersBlacklistErrorMessage(
  error: unknown,
  t: TranslatorFn,
  fallbackKey = 'LOAD_FAILED',
): string {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return t('ERRORS_NETWORK');
  }
  if (error instanceof ApiResponseError) {
    const status = error.statusCode;
    if (
      status === ADMIN_MEMBERS_BLACKLIST_HTTP_STATUS.REQUEST_TIMEOUT ||
      status === ADMIN_MEMBERS_BLACKLIST_HTTP_STATUS.GATEWAY_TIMEOUT ||
      error.errorCode === 'TIMEOUT'
    ) {
      return t('ERRORS_TIMEOUT');
    }
    if (error.errorCode === 'NETWORK_ERROR') {
      return t('ERRORS_NETWORK');
    }
    if (typeof status === 'number' && status >= ADMIN_MEMBERS_BLACKLIST_HTTP_STATUS.INTERNAL_SERVER_ERROR) {
      return t(fallbackKey);
    }
    const msg = error.message.trim();
    if (
      msg &&
      msg.length <= 180 &&
      !UNSAFE_MESSAGE_PATTERN.test(msg) &&
      !RAW_BACKEND_CODE_PATTERN.test(msg) &&
      !/^Request failed with status \d+$/i.test(msg)
    ) {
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
