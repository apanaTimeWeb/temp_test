// RESPONSIBILITY: NestJS module wiring for superadmin-system.module.ts: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> SuperadminSystemModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SystemAuditLogsModule } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-audit-logs/system-audit-logs.module.js';
import { SystemHealthOverviewModule } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/system-health-overview.module.js';

@Module({
  imports: [SystemHealthOverviewModule, SystemAuditLogsModule],
  exports: [SystemHealthOverviewModule, SystemAuditLogsModule],
})
export class SuperadminSystemModule {}
