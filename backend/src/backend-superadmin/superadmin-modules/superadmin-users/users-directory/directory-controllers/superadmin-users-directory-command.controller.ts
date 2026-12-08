import { Body, Controller, Headers, Post } from '@nestjs/common';
import {
  SUPERADMIN_USERS_DIRECTORY_PERMISSIONS,
  SUPERADMIN_USERS_DIRECTORY_ROUTE_PREFIX,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-constants/superadmin-users-directory-constants.js';
import { SuperadminUsersDirectoryBulkWhatsappDispatchService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-services/superadmin-users-directory-bulk-whatsapp-dispatch.service.js';
import { SuperadminUsersDirectoryUserCreateService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-services/superadmin-users-directory-user-create.service.js';
import type { UsersDirectoryActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-types/superadmin-users-directory-types.js';

@Controller(SUPERADMIN_USERS_DIRECTORY_ROUTE_PREFIX)
export class SuperadminUsersDirectoryCommandController {
  constructor(
    private readonly createService: SuperadminUsersDirectoryUserCreateService,
    private readonly whatsappService: SuperadminUsersDirectoryBulkWhatsappDispatchService,
  ) {}

  @Post()
  create(@Headers() headers: Record<string, string | undefined>, @Body() body: unknown) {
    return this.createService.create(this.extractActor(headers), body);
  }

  @Post('whatsapp-dispatch')
  dispatchWhatsapp(@Headers() headers: Record<string, string | undefined>, @Body() body: unknown) {
    return this.whatsappService.execute(this.extractActor(headers), body);
  }

  private extractActor(headers: Record<string, string | undefined>): UsersDirectoryActorContext {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : [
          SUPERADMIN_USERS_DIRECTORY_PERMISSIONS.CREATE,
          SUPERADMIN_USERS_DIRECTORY_PERMISSIONS.WHATSAPP_DISPATCH,
        ];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
      requestId: headers['x-request-id'] ?? 'req-default',
    };
  }
}
