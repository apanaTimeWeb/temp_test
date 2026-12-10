// RESPONSIBILITY: Typed exceptions for member enquiries.
// FLOW: AdminMembersEnquiriesService -> AdminMembersEnquiriesValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_MEMBERS_ENQUIRIES_ERRORS } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-constants/admin-members-enquiries.constants.js';

export class AdminMembersEnquiriesValidationException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_ENQUIRIES_ERRORS.VALIDATION_FAILED.errorCode;
  constructor(detail?: string, fieldErrors?: Record<string, string[]>) {
    super({ error: ADMIN_MEMBERS_ENQUIRIES_ERRORS.VALIDATION_FAILED.error, errorCode: ADMIN_MEMBERS_ENQUIRIES_ERRORS.VALIDATION_FAILED.errorCode, message: detail ?? ADMIN_MEMBERS_ENQUIRIES_ERRORS.VALIDATION_FAILED.messageKey, ...(fieldErrors ? { fieldErrors } : {}) }, HttpStatus.BAD_REQUEST);
  }
}

export class AdminMembersEnquiriesNotFoundException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_ENQUIRIES_ERRORS.NOT_FOUND.errorCode;
  constructor() {
    super({ error: ADMIN_MEMBERS_ENQUIRIES_ERRORS.NOT_FOUND.error, errorCode: ADMIN_MEMBERS_ENQUIRIES_ERRORS.NOT_FOUND.errorCode, message: 'ADMIN.MEMBERS_ENQUIRIES.NOT_FOUND' }, HttpStatus.NOT_FOUND);
  }
}

export class AdminMembersEnquiriesDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_ENQUIRIES_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  constructor() {
    super({ error: ADMIN_MEMBERS_ENQUIRIES_ERRORS.DATABASE_UNAVAILABLE.error, errorCode: ADMIN_MEMBERS_ENQUIRIES_ERRORS.DATABASE_UNAVAILABLE.errorCode, message: 'ADMIN.MEMBERS_ENQUIRIES.DATABASE_UNAVAILABLE' }, HttpStatus.SERVICE_UNAVAILABLE);
  }
}

export class AdminMembersEnquiriesTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_ENQUIRIES_ERRORS.TRANSACTION_FAILED.errorCode;
  constructor() {
    super({ error: ADMIN_MEMBERS_ENQUIRIES_ERRORS.TRANSACTION_FAILED.error, errorCode: ADMIN_MEMBERS_ENQUIRIES_ERRORS.TRANSACTION_FAILED.errorCode, message: 'ADMIN.MEMBERS_ENQUIRIES.TRANSACTION_FAILED' }, HttpStatus.INTERNAL_SERVER_ERROR);
  }
}
