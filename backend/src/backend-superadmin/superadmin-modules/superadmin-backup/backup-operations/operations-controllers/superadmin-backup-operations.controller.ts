import { Body, Controller, Get, Headers, Post } from '@nestjs/common';
import { SuperadminBackupOperationsService } from '@/backend-superadmin/superadmin-modules/superadmin-backup/backup-operations/operations-services/superadmin-backup-operations.service.js';

@Controller('superadmin/backup/operations')
export class SuperadminBackupOperationsQueryController {
  constructor(private readonly service: SuperadminBackupOperationsService) {}

  @Get()
  list(@Headers() headers: Record<string, string | undefined>) {
    return this.service.list(this.extractActor(headers));
  }

  private extractActor(headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : ['superadmin.backup.view', 'superadmin.backup.trigger'];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    };
  }
}

@Controller('superadmin/backup/operations')
export class SuperadminBackupOperationsCommandController {
  constructor(private readonly service: SuperadminBackupOperationsService) {}

  @Post()
  trigger(@Headers() headers: Record<string, string | undefined>, @Body() body: unknown) {
    return this.service.trigger(this.extractActor(headers), body);
  }

  private extractActor(headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : ['superadmin.backup.view', 'superadmin.backup.trigger'];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    };
  }
}
