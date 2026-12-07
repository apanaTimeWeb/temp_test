import { Module } from '@nestjs/common';
import { SuperadminSecurityThreatsController } from './threats-controllers/superadmin-security-threats.controller.ts';
import { SuperadminSecurityThreatsService } from './threats-services/superadmin-security-threats.service.ts';

@Module({
  controllers: [SuperadminSecurityThreatsController],
  providers: [SuperadminSecurityThreatsService],
  exports: [SuperadminSecurityThreatsService],
})
export class SecurityThreatsModule {}
