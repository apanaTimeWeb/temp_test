// RESPONSIBILITY: NestJS module wiring for system-audit-logs with SuperadminCoreModule and explicit factory DI.
// FLOW: superadmin domain aggregator module -> SystemAuditLogsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminCoreModule } from '@/backend-superadmin/superadmin-core/superadmin-core.module.js';
import { SuperadminSystemAuditLogsController } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-audit-logs/audit-logs-controllers/superadmin-system-audit-logs.controller.js';
import { SuperadminSystemAuditLogsStoreRepository } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-audit-logs/audit-logs-repositories/superadmin-system-audit-logs-store.repository.js';
import { SuperadminSystemAuditLogsService } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-audit-logs/audit-logs-services/superadmin-system-audit-logs.service.js';

@Module({
  imports: [SuperadminCoreModule],
  controllers: [SuperadminSystemAuditLogsController],
  providers: [
    SuperadminSystemAuditLogsStoreRepository,
    {
      provide: SuperadminSystemAuditLogsService,
      useFactory: (repo: SuperadminSystemAuditLogsStoreRepository) =>
        new SuperadminSystemAuditLogsService(repo),
      inject: [SuperadminSystemAuditLogsStoreRepository],
    },
  ],
  exports: [SuperadminSystemAuditLogsStoreRepository, SuperadminSystemAuditLogsService],
})
export class SystemAuditLogsModule {}
