import { Body, Controller, Get, Headers, Post } from '@nestjs/common';
import { SuperadminRestoreOperationsService } from '@/backend-superadmin/superadmin-modules/superadmin-restore/restore-operations/operations-services/superadmin-restore-operations.service.js';

@Controller('superadmin/restore/operations')
export class SuperadminRestoreOperationsQueryController {
  constructor(private readonly service: SuperadminRestoreOperationsService) {}

  @Get()
  list(@Headers() headers: Record<string, string | undefined>) {
    return this.service.list(this.extractActor(headers));
  }

  private extractActor(headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : ['superadmin.restore.view', 'superadmin.restore.execute'];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    };
  }
}

@Controller('superadmin/restore/operations')
export class SuperadminRestoreOperationsCommandController {
  constructor(private readonly service: SuperadminRestoreOperationsService) {}

  @Post()
  execute(@Headers() headers: Record<string, string | undefined>, @Body() body: unknown) {
    return this.service.executeRestore(this.extractActor(headers), body);
  }

  private extractActor(headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : ['superadmin.restore.view', 'superadmin.restore.execute'];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    };
  }
}
