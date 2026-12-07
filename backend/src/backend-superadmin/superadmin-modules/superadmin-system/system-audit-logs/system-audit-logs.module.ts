import { Module } from '@nestjs/common';
import { SuperadminSystemAuditLogsController } from './audit-logs-controllers/superadmin-system-audit-logs.controller.ts';
import { SuperadminSystemAuditLogsService } from './audit-logs-services/superadmin-system-audit-logs.service.ts';

@Module({
  controllers: [SuperadminSystemAuditLogsController],
  providers: [SuperadminSystemAuditLogsService],
  exports: [SuperadminSystemAuditLogsService],
})
export class SystemAuditLogsModule {}
