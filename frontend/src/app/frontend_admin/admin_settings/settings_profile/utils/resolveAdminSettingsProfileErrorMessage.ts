// RESPONSIBILITY: Safe localized error sanitizer and formula-safe CSV cell escaping for settings_profile.
import { ADMIN_SETTINGS_PROFILE_HTTP_STATUS } from '@/app/frontend_admin/admin_settings/settings_profile/constants/admin_settings_profile.constants';
import { ApiResponseError } from '@/lib/apiSchema';

export interface SettingsProfileErrorMessages {
  network: string;
  timeout: string;
  generic: string;
}

const RAW_BACKEND_CODE_PATTERN = /^[A-Z0-9_.:-]{4,}$/;
const UNSAFE_MESSAGE_PATTERN =
  /(?:sql|prisma|typeorm|postgres|column\s+"|relation\s+"|syntax|stack|traceback|econn|enotfound|typeerror|referenceerror|cannot read|undefined is not|fetch failed|networkerror|exception|internal server error|select\s+.+\s+from|insert\s+into|update\s+.+\s+set|delete\s+from)/i;

const PLAIN_SIGNED_NUMBER = /^-?\d+(?:\.\d+)?$/;

const DEFAULT_MESSAGES: SettingsProfileErrorMessages = {
  network: 'Network error. Please check your connection and try again.',
  timeout: 'Request timed out. Please try again.',
  generic: 'Unable to complete profile settings request. Please try again.',
};

export function resolveAdminSettingsProfileErrorMessage(
  error: unknown,
  messages: Partial<SettingsProfileErrorMessages> = {},
): string {
  const dict: SettingsProfileErrorMessages = {
    network: messages.network ?? DEFAULT_MESSAGES.network,
    timeout: messages.timeout ?? DEFAULT_MESSAGES.timeout,
    generic: messages.generic ?? DEFAULT_MESSAGES.generic,
  };

  if (error instanceof ApiResponseError) {
    if (
      error.statusCode === ADMIN_SETTINGS_PROFILE_HTTP_STATUS.REQUEST_TIMEOUT ||
      error.errorCode === 'TIMEOUT'
    ) {
      return dict.timeout;
    }
    if (error.errorCode === 'NETWORK_ERROR') {
      return dict.network;
    }
    if (Array.isArray(error.validationErrors) && error.validationErrors.length > 0) {
      const firstErr = error.validationErrors[0];
      const fieldMsg = typeof firstErr?.message === 'string' ? firstErr.message.trim() : '';
      if (
        fieldMsg.length > 0 &&
        fieldMsg.length <= 180 &&
        !UNSAFE_MESSAGE_PATTERN.test(fieldMsg) &&
        !RAW_BACKEND_CODE_PATTERN.test(fieldMsg)
      ) {
        return firstErr.field ? `${firstErr.field}: ${fieldMsg}` : fieldMsg;
      }
      return dict.generic;
    }
    const candidate = error.message.trim();
    if (
      candidate.length > 0 &&
      candidate.length <= 180 &&
      !UNSAFE_MESSAGE_PATTERN.test(candidate) &&
      !RAW_BACKEND_CODE_PATTERN.test(candidate)
    ) {
      return candidate;
    }
    return dict.generic;
  }

  if (error instanceof Error) {
    const lower = error.message.toLowerCase();
    if (lower.includes('timeout') || lower.includes('aborted')) return dict.timeout;
    if (lower.includes('network') || lower.includes('failed to fetch')) return dict.network;
  }

  return dict.generic;
}

export function toProfileApiError(
  res: { message?: string; errorCode?: string; statusCode?: number; requestId?: string; validationErrors?: { field: string; message: string }[] },
  fallback: string,
): ApiResponseError {
  return new ApiResponseError(res.message || fallback, {
    errorCode: res.errorCode,
    statusCode: res.statusCode,
    requestId: res.requestId,
    validationErrors: res.validationErrors,
  });
}

export function escapeAdminProfileCsvCell(value: unknown): string {
  if (value === null || value === undefined) return '""';
  if (typeof value === 'number' && Number.isFinite(value)) return `"${value}"`;
  const raw = String(value);
  const needsPrefix = /^[=+\-@\t\r]/.test(raw) && !PLAIN_SIGNED_NUMBER.test(raw.trim());
  const safe = needsPrefix ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}
