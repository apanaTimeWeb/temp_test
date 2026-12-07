import { Module } from '@nestjs/common';
import { SystemAuditLogsModule } from './system-audit-logs/system-audit-logs.module.ts';
import { SystemHealthOverviewModule } from './system-health-overview/system-health-overview.module.ts';

@Module({
  imports: [SystemHealthOverviewModule, SystemAuditLogsModule],
  exports: [SystemHealthOverviewModule, SystemAuditLogsModule],
})
export class SuperadminSystemModule {}
