// RESPONSIBILITY: Module constants, StatusCodes HTTP map, and backend DTO limits for manager QR attendance scanner.
import { StatusCodes } from 'http-status-codes';

export const MANAGER_ATTENDANCE_QR_SCANNER_HTTP_STATUS = {
  BAD_REQUEST: StatusCodes.BAD_REQUEST,
  UNAUTHORIZED: StatusCodes.UNAUTHORIZED,
  FORBIDDEN: StatusCodes.FORBIDDEN,
  NOT_FOUND: StatusCodes.NOT_FOUND,
  CONFLICT: StatusCodes.CONFLICT,
  TOO_MANY_REQUESTS: StatusCodes.TOO_MANY_REQUESTS,
  INTERNAL_SERVER_ERROR: StatusCodes.INTERNAL_SERVER_ERROR,
  BAD_GATEWAY: StatusCodes.BAD_GATEWAY,
} as const;

export const MANAGER_ATTENDANCE_QR_SCANNER_LIMITS = {
  SMART_ID_MAX: 255,
  RECENT_LIMIT_DEFAULT: 100,
  RECENT_LIMIT_MAX: 100,
  SESSION_PIN_MIN: 4,
  SESSION_PIN_MAX: 32,
  SCAN_DEBOUNCE_MS: 1500,
  CAMERA_DEDUP_MS: 3000,
} as const;

export const MANAGER_ATTENDANCE_QR_SCANNER_ACTIONS = ['AUTO', 'CHECK_IN', 'CHECK_OUT'] as const;
export const KIOSK_LOCK_STORAGE_KEY = 'sl360_mgr_qr_kiosk_lock_v1';
