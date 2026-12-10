// RESPONSIBILITY: Typed exception classes and error codes for usage-quota-requests.
// FLOW: SuperadminUsageQuotaRequestsAuthorizationService | SuperadminUsageQuotaRequestsQuotaRequestApproveService | SuperadminUsageQuotaRequestsQuotaRequestRejectService -> SuperadminUsageQuotaRequestsForbiddenException -> HTTP error mapping

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';

export class SuperadminUsageQuotaRequestsForbiddenException extends ForbiddenException {
  constructor(message = 'USAGE.QUOTA_REQUESTS.FORBIDDEN') {
    super(message);
  }
}

export class SuperadminUsageQuotaRequestsNotFoundException extends NotFoundException {
  constructor(requestId: string) {
    super(`USAGE.QUOTA_REQUESTS.NOT_FOUND:${requestId}`);
  }
}

export class SuperadminUsageQuotaRequestsValidationException extends BadRequestException {
  constructor(message = 'USAGE.QUOTA_REQUESTS.VALIDATION_FAILED') {
    super(message);
  }
}

export class SuperadminUsageQuotaRequestsConflictException extends ConflictException {
  constructor(message = 'USAGE.QUOTA_REQUESTS.CONFLICT') {
    super(message);
  }
}
