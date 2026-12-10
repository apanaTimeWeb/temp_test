// RESPONSIBILITY: NestJS module wiring for system-audit-logs: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> SystemAuditLogsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminSystemAuditLogsController } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-audit-logs/audit-logs-controllers/superadmin-system-audit-logs.controller.js';
import { SuperadminSystemAuditLogsService } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-audit-logs/audit-logs-services/superadmin-system-audit-logs.service.js';

@Module({
  controllers: [SuperadminSystemAuditLogsController],
  providers: [SuperadminSystemAuditLogsService],
  exports: [SuperadminSystemAuditLogsService],
})
export class SystemAuditLogsModule {}
