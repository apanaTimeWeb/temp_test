// RESPONSIBILITY: Typed exception classes and error codes for communication-notices.
// FLOW: Service / OverviewRepository -> SuperadminCommunicationNotices*Exception -> NestJS global exception filter

import {
  BadRequestException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

export class SuperadminCommunicationNoticesForbiddenException extends ForbiddenException {
  constructor(message = 'COMMUNICATION.NOTICES.FORBIDDEN') {
    super(message);
  }
}

export class SuperadminCommunicationNoticesValidationException extends BadRequestException {
  constructor(message = 'COMMUNICATION.NOTICES.VALIDATION_FAILED') {
    super(message);
  }
}

export class SuperadminCommunicationNoticesNotFoundException extends NotFoundException {
  constructor(noticeId: string) {
    super(`COMMUNICATION.NOTICES.NOT_FOUND:${noticeId}`);
  }
}

export class SuperadminCommunicationNoticesInternalException extends InternalServerErrorException {
  constructor(message = 'COMMUNICATION.NOTICES.INTERNAL_ERROR') {
    super(message);
  }
}
