// RESPONSIBILITY: Strict NestJS ValidationPipe for superadmin DTOs with whitelist and forbidNonWhitelisted enabled.
// FLOW: HTTP Request -> SuperadminValidationPipe -> Controller

import { Injectable, ValidationPipe } from '@nestjs/common';

@Injectable()
export class SuperadminValidationPipe extends ValidationPipe {
  constructor() {
    super({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    });
  }
}
