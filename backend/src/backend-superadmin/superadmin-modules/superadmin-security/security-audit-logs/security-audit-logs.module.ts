import { Module } from '@nestjs/common';
import { SuperadminSecurityAuditLogsController } from './audit-logs-controllers/superadmin-security-audit-logs.controller.ts';
import { SuperadminSecurityAuditLogsService } from './audit-logs-services/superadmin-security-audit-logs.service.ts';

@Module({
  controllers: [SuperadminSecurityAuditLogsController],
  providers: [SuperadminSecurityAuditLogsService],
  exports: [SuperadminSecurityAuditLogsService],
})
export class SecurityAuditLogsModule {}
