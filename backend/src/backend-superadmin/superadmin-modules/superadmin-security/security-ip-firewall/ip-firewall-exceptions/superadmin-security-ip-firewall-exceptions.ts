// RESPONSIBILITY: Domain-typed HTTP exceptions for superadmin-security-ip-firewall.
// FLOW: services/repositories -> superadmin-security-ip-firewall-exceptions.ts -> NestJS global exception filter

import {
  BadRequestException,
  ForbiddenException,
  InternalServerErrorException,
} from '@nestjs/common';

export class SuperadminSecurityIpFirewallForbiddenException extends ForbiddenException {
  constructor(
    errorCode = 'SECURITY.IP_FIREWALL.FORBIDDEN',
    message = 'Insufficient IP firewall management permissions.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminSecurityIpFirewallValidationException extends BadRequestException {
  constructor(
    errorCode = 'SECURITY.IP_FIREWALL.VALIDATION_FAILED',
    message = 'Invalid IP firewall rule payload.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminSecurityIpFirewallInternalException extends InternalServerErrorException {
  constructor(
    errorCode = 'SECURITY.IP_FIREWALL.INTERNAL_ERROR',
    message = 'IP firewall persistence query failed.',
  ) {
    super({ errorCode, message });
  }
}
