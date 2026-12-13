// RESPONSIBILITY: Domain-typed HTTP exceptions for superadmin-messaging-wallets-credit-overview.
// FLOW: services/repositories -> superadmin-messaging-wallets-credit-overview-exceptions.ts -> NestJS global exception filter

import { ForbiddenException, InternalServerErrorException } from '@nestjs/common';

export class SuperadminMessagingWalletsForbiddenException extends ForbiddenException {
  constructor(
    errorCode = 'MESSAGING_WALLETS.FORBIDDEN',
    message = 'Insufficient messaging wallet permissions.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminMessagingWalletsInternalException extends InternalServerErrorException {
  constructor(
    errorCode = 'MESSAGING_WALLETS.INTERNAL_ERROR',
    message = 'Messaging wallets persistence query failed.',
  ) {
    super({ errorCode, message });
  }
}
