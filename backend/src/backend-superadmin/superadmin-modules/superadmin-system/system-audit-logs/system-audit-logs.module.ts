// RESPONSIBILITY: NestJS module wiring for system-audit-logs: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> SystemAuditLogsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminSystemAuditLogsController } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-audit-logs/audit-logs-controllers/superadmin-system-audit-logs.controller.js';
import { SuperadminSystemAuditLogsStoreRepository } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-audit-logs/audit-logs-repositories/superadmin-system-audit-logs-store.repository.js';
import { SuperadminSystemAuditLogsService } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-audit-logs/audit-logs-services/superadmin-system-audit-logs.service.js';

@Module({
  controllers: [SuperadminSystemAuditLogsController],
  providers: [SuperadminSystemAuditLogsStoreRepository, SuperadminSystemAuditLogsService],
  exports: [SuperadminSystemAuditLogsStoreRepository, SuperadminSystemAuditLogsService],
})
export class SystemAuditLogsModule {}
