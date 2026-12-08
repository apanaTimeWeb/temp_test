import { Body, Controller, Get, Headers, Post } from '@nestjs/common';
import { SuperadminExportManagementService } from '@/backend-superadmin/superadmin-modules/superadmin-export/export-management/management-services/superadmin-export-management.service.js';

@Controller('superadmin/export/management')
export class SuperadminExportManagementQueryController {
  constructor(private readonly service: SuperadminExportManagementService) {}

  @Get()
  list(@Headers() headers: Record<string, string | undefined>) {
    return this.service.list(this.extractActor(headers));
  }

  private extractActor(headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : ['superadmin.export.view', 'superadmin.export.create'];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    };
  }
}

@Controller('superadmin/export/management')
export class SuperadminExportManagementCommandController {
  constructor(private readonly service: SuperadminExportManagementService) {}

  @Post()
  requestExport(@Headers() headers: Record<string, string | undefined>, @Body() body: unknown) {
    return this.service.requestExport(this.extractActor(headers), body);
  }

  private extractActor(headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : ['superadmin.export.view', 'superadmin.export.create'];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    };
  }
}
