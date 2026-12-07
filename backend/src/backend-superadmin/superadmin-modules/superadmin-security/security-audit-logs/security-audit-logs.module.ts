import { Module } from '@nestjs/common';
import { SuperadminSecurityAuditLogsController } from './audit-logs-controllers/superadmin-security-audit-logs.controller.ts';
import { SuperadminSecurityAuditLogsRepository } from './audit-logs-repositories/superadmin-security-audit-logs.repository.ts';
import { SuperadminSecurityAuditLogsService } from './audit-logs-services/superadmin-security-audit-logs.service.ts';

@Module({
  controllers: [SuperadminSecurityAuditLogsController],
  providers: [SuperadminSecurityAuditLogsRepository, SuperadminSecurityAuditLogsService],
  exports: [SuperadminSecurityAuditLogsRepository, SuperadminSecurityAuditLogsService],
})
export class SecurityAuditLogsModule {}
