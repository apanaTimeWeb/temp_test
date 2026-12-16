// RESPONSIBILITY: NestJS module wiring for security-audit-logs: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> SecurityAuditLogsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminCoreModule } from '@/backend-superadmin/superadmin-core/superadmin-core.module.js';
import { SuperadminSecurityAuditLogsController } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-audit-logs/audit-logs-controllers/superadmin-security-audit-logs.controller.js';
import { SuperadminSecurityAuditLogsRepository } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-audit-logs/audit-logs-repositories/superadmin-security-audit-logs.repository.js';
import { SuperadminSecurityAuditLogsService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-audit-logs/audit-logs-services/superadmin-security-audit-logs.service.js';

@Module({
  imports: [SuperadminCoreModule],
  controllers: [SuperadminSecurityAuditLogsController],
  providers: [
    SuperadminSecurityAuditLogsRepository,
    {
      provide: SuperadminSecurityAuditLogsService,
      useFactory: (repo: SuperadminSecurityAuditLogsRepository) =>
        new SuperadminSecurityAuditLogsService(repo),
      inject: [SuperadminSecurityAuditLogsRepository],
    },
  ],
  exports: [SuperadminSecurityAuditLogsRepository, SuperadminSecurityAuditLogsService],
})
export class SecurityAuditLogsModule {}
