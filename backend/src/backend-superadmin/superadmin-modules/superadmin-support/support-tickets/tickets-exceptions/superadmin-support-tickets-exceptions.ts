// RESPONSIBILITY: Domain-typed HTTP exceptions for superadmin-support-tickets.
// FLOW: services/repositories -> superadmin-support-tickets-exceptions.ts -> CoreApiExceptionFilter

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

export class SuperadminSupportTicketsForbiddenException extends ForbiddenException {
  constructor(
    errorCode = 'SUPPORT.TICKETS.FORBIDDEN',
    message = 'Insufficient support tickets permissions.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminSupportTicketsValidationException extends BadRequestException {
  constructor(
    errorCode = 'SUPPORT.TICKETS.VALIDATION_FAILED',
    message = 'Invalid support ticket payload.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminSupportTicketsNotFoundException extends NotFoundException {
  constructor(
    errorCode = 'SUPPORT.TICKETS.NOT_FOUND',
    message = 'Support ticket was not found.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminSupportTicketsConflictException extends ConflictException {
  constructor(
    errorCode = 'SUPPORT.TICKETS.CONFLICT',
    message = 'Support ticket record conflict.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminSupportTicketsInternalException extends InternalServerErrorException {
  constructor(
    errorCode = 'SUPPORT.TICKETS.INTERNAL_ERROR',
    message = 'Support tickets persistence query failed.',
  ) {
    super({ errorCode, message });
  }
}
