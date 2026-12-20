// RESPONSIBILITY: Typed exception classes and structured error codes for data-archival-retention-policy.
// FLOW: Service / Repository -> SuperadminDataArchivalRetentionPolicy*Exception -> NestJS global exception filter

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

export interface DataArchivalErrorBody {
  errorCode: string;
  messageKey: string;
  message: string;
}

function buildErrorBody(errorCode: string, messageKey: string, message: string): DataArchivalErrorBody {
  return { errorCode, messageKey, message };
}

export class SuperadminDataArchivalRetentionPolicyForbiddenException extends ForbiddenException {
  constructor(message = 'DATA_ARCHIVAL.FORBIDDEN') {
    super(buildErrorBody('DATA_ARCHIVAL.FORBIDDEN', 'errors.forbidden', message));
  }
}

export class SuperadminDataArchivalRetentionPolicyValidationException extends BadRequestException {
  constructor(message = 'DATA_ARCHIVAL.VALIDATION_FAILED', errorCode = 'DATA_ARCHIVAL.VALIDATION_FAILED') {
    super(buildErrorBody(errorCode, 'errors.validationFailed', message));
  }
}

export class SuperadminDataArchivalRetentionPolicyNotFoundException extends NotFoundException {
  constructor(resourceId: string) {
    super(buildErrorBody('DATA_ARCHIVAL.NOT_FOUND', 'errors.notFound', `DATA_ARCHIVAL.NOT_FOUND:${resourceId}`));
  }
}

export class SuperadminDataArchivalRetentionPolicyConflictException extends ConflictException {
  constructor(message = 'DATA_ARCHIVAL.CONFLICT') {
    super(buildErrorBody('DATA_ARCHIVAL.CONFLICT', 'errors.conflict', message));
  }
}

export class SuperadminDataArchivalRetentionPolicyInternalException extends InternalServerErrorException {
  constructor(message = 'DATA_ARCHIVAL.INTERNAL_ERROR') {
    super(buildErrorBody('DATA_ARCHIVAL.INTERNAL_ERROR', 'errors.internalError', message));
  }
}
