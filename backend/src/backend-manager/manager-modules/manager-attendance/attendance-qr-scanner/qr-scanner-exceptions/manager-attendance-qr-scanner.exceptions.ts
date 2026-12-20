// RESPONSIBILITY: Typed HTTP exceptions for manager QR attendance scanner (Rule 64).
// FLOW: repositories | service -> ManagerAttendanceQrScanner*Exception -> HTTP error envelope

import { HttpException, HttpStatus } from '@nestjs/common';

import { MANAGER_QR_SCANNER_ERRORS } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-constants/manager-attendance-qr-scanner.constants.js';

export class ManagerAttendanceQrScannerValidationException extends HttpException {
  readonly errorCode = MANAGER_QR_SCANNER_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_QR_SCANNER_ERRORS.VALIDATION_FAILED.error,
        errorCode: MANAGER_QR_SCANNER_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? MANAGER_QR_SCANNER_ERRORS.VALIDATION_FAILED.message,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class ManagerAttendanceQrScannerForbiddenException extends HttpException {
  readonly errorCode = MANAGER_QR_SCANNER_ERRORS.FORBIDDEN.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_QR_SCANNER_ERRORS.FORBIDDEN.error,
        errorCode: MANAGER_QR_SCANNER_ERRORS.FORBIDDEN.errorCode,
        message: detail ?? MANAGER_QR_SCANNER_ERRORS.FORBIDDEN.message,
      },
      HttpStatus.FORBIDDEN,
    );
  }
}

export class ManagerAttendanceQrScannerConflictException extends HttpException {
  readonly errorCode = MANAGER_QR_SCANNER_ERRORS.CONFLICT.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_QR_SCANNER_ERRORS.CONFLICT.error,
        errorCode: MANAGER_QR_SCANNER_ERRORS.CONFLICT.errorCode,
        message: detail ?? MANAGER_QR_SCANNER_ERRORS.CONFLICT.message,
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class ManagerAttendanceQrScannerNotFoundException extends HttpException {
  readonly errorCode = MANAGER_QR_SCANNER_ERRORS.NOT_FOUND.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_QR_SCANNER_ERRORS.NOT_FOUND.error,
        errorCode: MANAGER_QR_SCANNER_ERRORS.NOT_FOUND.errorCode,
        message: detail ?? MANAGER_QR_SCANNER_ERRORS.NOT_FOUND.message,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class ManagerAttendanceQrScannerDatabaseUnavailableException extends HttpException {
  readonly errorCode = MANAGER_QR_SCANNER_ERRORS.DATABASE_UNAVAILABLE.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_QR_SCANNER_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: MANAGER_QR_SCANNER_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: MANAGER_QR_SCANNER_ERRORS.DATABASE_UNAVAILABLE.message,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class ManagerAttendanceQrScannerTransactionFailedException extends HttpException {
  readonly errorCode = MANAGER_QR_SCANNER_ERRORS.TRANSACTION_FAILED.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_QR_SCANNER_ERRORS.TRANSACTION_FAILED.error,
        errorCode: MANAGER_QR_SCANNER_ERRORS.TRANSACTION_FAILED.errorCode,
        message: MANAGER_QR_SCANNER_ERRORS.TRANSACTION_FAILED.message,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
