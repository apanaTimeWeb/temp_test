// RESPONSIBILITY: Typed exception classes and error codes for communication-notices.
// FLOW: Service / OverviewRepository -> SuperadminCommunicationNotices*Exception -> NestJS global exception filter

import {
  BadRequestException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

export class SuperadminCommunicationNoticesForbiddenException extends ForbiddenException {
  readonly errorCode = 'COMMUNICATION.NOTICES.FORBIDDEN' as const;
  readonly messageKey = 'errors.forbidden' as const;

  constructor(message: string = 'COMMUNICATION.NOTICES.FORBIDDEN') {
    super(message);
  }
}

export class SuperadminCommunicationNoticesValidationException extends BadRequestException {
  readonly errorCode = 'COMMUNICATION.NOTICES.VALIDATION_FAILED' as const;
  readonly messageKey = 'errors.validation_failed' as const;

  constructor(message: string = 'COMMUNICATION.NOTICES.VALIDATION_FAILED') {
    super(message);
  }
}

export class SuperadminCommunicationNoticesNotFoundException extends NotFoundException {
  readonly errorCode = 'COMMUNICATION.NOTICES.NOT_FOUND' as const;
  readonly messageKey = 'errors.not_found' as const;

  constructor(noticeId: string) {
    super(`COMMUNICATION.NOTICES.NOT_FOUND:${noticeId}`);
  }
}

export class SuperadminCommunicationNoticesInternalException extends InternalServerErrorException {
  readonly errorCode = 'COMMUNICATION.NOTICES.INTERNAL_ERROR' as const;
  readonly messageKey = 'errors.internal_error' as const;

  constructor(message: string = 'COMMUNICATION.NOTICES.INTERNAL_ERROR') {
    super(message);
  }
}
