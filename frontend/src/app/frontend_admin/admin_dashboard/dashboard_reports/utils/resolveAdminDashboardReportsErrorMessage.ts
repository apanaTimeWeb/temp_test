// RESPONSIBILITY: Safely maps API, network, timeout, and unknown errors to localized user-facing fallback messages.
import { ADMIN_DASHBOARD_REPORTS_HTTP_STATUS } from '@/app/frontend_admin/admin_dashboard/dashboard_reports/constants/admin_dashboard_reports.constants';
import { ApiResponseError } from '@/lib/apiSchema';

type TranslatorFn = (key: string) => string;

const RAW_BACKEND_CODE_PATTERN = /^[A-Z0-9_.:-]+$/;
const RAW_DB_OR_ORM_PATTERN = /\b(sql|prisma|typeorm|postgres|pg_|duplicate key|constraint|foreign key|violates|syntax error|column\s|relation\s)/i;

/**
 * Resolves a plain-text user-facing error message without exposing stack traces,
 * raw JS fetch errors, or unlocalized backend exception keys.
 */
export function resolveAdminDashboardReportsErrorMessage(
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
      status === ADMIN_DASHBOARD_REPORTS_HTTP_STATUS.REQUEST_TIMEOUT ||
      status === ADMIN_DASHBOARD_REPORTS_HTTP_STATUS.GATEWAY_TIMEOUT
    ) {
      return t('ERRORS_TIMEOUT');
    }
    if (typeof status === 'number' && status >= ADMIN_DASHBOARD_REPORTS_HTTP_STATUS.INTERNAL_SERVER_ERROR) {
      return t(fallbackKey);
    }
    const msg = error.message.trim();
    if (
      msg &&
      !RAW_BACKEND_CODE_PATTERN.test(msg) &&
      !RAW_DB_OR_ORM_PATTERN.test(msg) &&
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
