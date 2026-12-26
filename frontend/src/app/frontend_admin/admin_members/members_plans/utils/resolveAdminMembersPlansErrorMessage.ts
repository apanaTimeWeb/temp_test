// RESPONSIBILITY: Safely maps API, network, timeout, and unknown errors to localized user-facing fallback messages.
import { ADMIN_MEMBERS_PLANS_HTTP_STATUS } from '@/app/frontend_admin/admin_members/members_plans/constants/admin_members_plans.constants';
import { ApiResponseError } from '@/lib/apiSchema';

type TranslatorFn = (key: string) => string;

const RAW_BACKEND_CODE_PATTERN = /^[A-Z0-9_.:-]{4,}$/;
const UNSAFE_MESSAGE_PATTERN =
  /(?:sql|prisma|typeorm|postgres|pg_|queryfailed|constraint|relation|column|database|detail:|hint:|syntax|stack|traceback|econn|enotfound|connection refused|typeerror|referenceerror|cannot read|undefined is not|fetch failed|networkerror|exception|internal server error|bad gateway|gateway timeout|service unavailable)/i;

function safeFallback(t: TranslatorFn, fallbackKey: string): string {
  const resolved = t(fallbackKey);
  if (resolved && resolved !== fallbackKey) return resolved;
  const generic = t('LOAD_FAILED');
  return generic && generic !== 'LOAD_FAILED' ? generic : 'Request failed. Please try again.';
}

/**
 * Resolves a plain-text localized error message without leaking raw JS errors,
 * stack traces, SQL fragments, or unlocalized backend exception keys.
 */
export function resolveAdminMembersPlansErrorMessage(
  error: unknown,
  t: TranslatorFn,
  fallbackKey = 'LOAD_FAILED',
): string {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return t('ERRORS_NETWORK');
  }
  if (error instanceof ApiResponseError) {
    const status = error.statusCode;
    const code = (error.errorCode ?? '').toUpperCase();
    if (
      status === ADMIN_MEMBERS_PLANS_HTTP_STATUS.REQUEST_TIMEOUT ||
      status === ADMIN_MEMBERS_PLANS_HTTP_STATUS.GATEWAY_TIMEOUT ||
      code.includes('TIMEOUT')
    ) {
      return t('ERRORS_TIMEOUT');
    }
    if (code.includes('NETWORK_ERROR')) {
      return t('ERRORS_NETWORK');
    }
    if (typeof status === 'number' && status >= ADMIN_MEMBERS_PLANS_HTTP_STATUS.INTERNAL_SERVER_ERROR) {
      return safeFallback(t, fallbackKey);
    }
    const msg = error.message.trim();
    if (
      msg &&
      !RAW_BACKEND_CODE_PATTERN.test(msg) &&
      !UNSAFE_MESSAGE_PATTERN.test(msg) &&
      !/^Request failed with status \d+$/i.test(msg)
    ) {
      return msg;
    }
    return safeFallback(t, fallbackKey);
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
  return safeFallback(t, fallbackKey);
}
