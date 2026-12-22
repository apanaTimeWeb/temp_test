// RESPONSIBILITY: Typed exceptions with messageKey and validationErrors for member enquiries.
// FLOW: AdminMembersEnquiriesService -> typed exceptions -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_MEMBERS_ENQUIRIES_ERRORS } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-constants/admin-members-enquiries.constants.js';

export interface EnquiryValidationErrorItem {
  readonly field: string;
  readonly message: string;
}

export class AdminMembersEnquiriesValidationException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_ENQUIRIES_ERRORS.VALIDATION_FAILED.errorCode;
  readonly messageKey = ADMIN_MEMBERS_ENQUIRIES_ERRORS.VALIDATION_FAILED.messageKey;
  constructor(detail?: string, validationErrors?: EnquiryValidationErrorItem[]) {
    super(
      {
        error: ADMIN_MEMBERS_ENQUIRIES_ERRORS.VALIDATION_FAILED.error,
        errorCode: ADMIN_MEMBERS_ENQUIRIES_ERRORS.VALIDATION_FAILED.errorCode,
        messageKey: ADMIN_MEMBERS_ENQUIRIES_ERRORS.VALIDATION_FAILED.messageKey,
        message: detail ?? ADMIN_MEMBERS_ENQUIRIES_ERRORS.VALIDATION_FAILED.messageKey,
        ...(validationErrors ? { validationErrors } : {}),
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminMembersEnquiriesUnauthorizedException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_ENQUIRIES_ERRORS.UNAUTHORIZED.errorCode;
  readonly messageKey = ADMIN_MEMBERS_ENQUIRIES_ERRORS.UNAUTHORIZED.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_MEMBERS_ENQUIRIES_ERRORS.UNAUTHORIZED.error,
        errorCode: ADMIN_MEMBERS_ENQUIRIES_ERRORS.UNAUTHORIZED.errorCode,
        messageKey: ADMIN_MEMBERS_ENQUIRIES_ERRORS.UNAUTHORIZED.messageKey,
        message: detail ?? ADMIN_MEMBERS_ENQUIRIES_ERRORS.UNAUTHORIZED.messageKey,
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

export class AdminMembersEnquiriesNotFoundException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_ENQUIRIES_ERRORS.NOT_FOUND.errorCode;
  readonly messageKey = ADMIN_MEMBERS_ENQUIRIES_ERRORS.NOT_FOUND.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_MEMBERS_ENQUIRIES_ERRORS.NOT_FOUND.error,
        errorCode: ADMIN_MEMBERS_ENQUIRIES_ERRORS.NOT_FOUND.errorCode,
        messageKey: ADMIN_MEMBERS_ENQUIRIES_ERRORS.NOT_FOUND.messageKey,
        message: detail ?? ADMIN_MEMBERS_ENQUIRIES_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class AdminMembersEnquiriesConflictException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_ENQUIRIES_ERRORS.CONFLICT.errorCode;
  readonly messageKey = ADMIN_MEMBERS_ENQUIRIES_ERRORS.CONFLICT.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_MEMBERS_ENQUIRIES_ERRORS.CONFLICT.error,
        errorCode: ADMIN_MEMBERS_ENQUIRIES_ERRORS.CONFLICT.errorCode,
        messageKey: ADMIN_MEMBERS_ENQUIRIES_ERRORS.CONFLICT.messageKey,
        message: detail ?? ADMIN_MEMBERS_ENQUIRIES_ERRORS.CONFLICT.messageKey,
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class AdminMembersEnquiriesDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_ENQUIRIES_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  readonly messageKey = ADMIN_MEMBERS_ENQUIRIES_ERRORS.DATABASE_UNAVAILABLE.messageKey;
  constructor() {
    super(
      {
        error: ADMIN_MEMBERS_ENQUIRIES_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: ADMIN_MEMBERS_ENQUIRIES_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        messageKey: ADMIN_MEMBERS_ENQUIRIES_ERRORS.DATABASE_UNAVAILABLE.messageKey,
        message: ADMIN_MEMBERS_ENQUIRIES_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class AdminMembersEnquiriesTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_ENQUIRIES_ERRORS.TRANSACTION_FAILED.errorCode;
  readonly messageKey = ADMIN_MEMBERS_ENQUIRIES_ERRORS.TRANSACTION_FAILED.messageKey;
  constructor() {
    super(
      {
        error: ADMIN_MEMBERS_ENQUIRIES_ERRORS.TRANSACTION_FAILED.error,
        errorCode: ADMIN_MEMBERS_ENQUIRIES_ERRORS.TRANSACTION_FAILED.errorCode,
        messageKey: ADMIN_MEMBERS_ENQUIRIES_ERRORS.TRANSACTION_FAILED.messageKey,
        message: ADMIN_MEMBERS_ENQUIRIES_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
