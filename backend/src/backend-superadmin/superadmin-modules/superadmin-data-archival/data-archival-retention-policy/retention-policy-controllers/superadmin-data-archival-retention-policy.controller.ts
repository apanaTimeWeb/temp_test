import { Body, Controller, Get, Headers, Put } from '@nestjs/common';
import { SuperadminDataArchivalRetentionPolicyService } from '@/backend-superadmin/superadmin-modules/superadmin-data-archival/data-archival-retention-policy/retention-policy-services/superadmin-data-archival-retention-policy.service.js';

@Controller('superadmin/data-archival/retention-policy')
export class SuperadminDataArchivalRetentionPolicyQueryController {
  constructor(private readonly service: SuperadminDataArchivalRetentionPolicyService) {}

  @Get()
  getPolicy(@Headers() headers: Record<string, string | undefined>) {
    return this.service.getPolicy(this.extractActor(headers));
  }

  private extractActor(headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : ['superadmin.data_archival.view', 'superadmin.data_archival.manage'];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    };
  }
}

@Controller('superadmin/data-archival/retention-policy')
export class SuperadminDataArchivalRetentionPolicyCommandController {
  constructor(private readonly service: SuperadminDataArchivalRetentionPolicyService) {}

  @Put()
  updatePolicy(@Headers() headers: Record<string, string | undefined>, @Body() body: unknown) {
    return this.service.updatePolicy(this.extractActor(headers), body);
  }

  private extractActor(headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : ['superadmin.data_archival.view', 'superadmin.data_archival.manage'];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    };
  }
}
