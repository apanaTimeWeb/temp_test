// FLOW: HTTP -> Controller -> Service
import { Body, Controller, Headers, Post, UseGuards, UseInterceptors } from '@nestjs/common';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import {
  SUPERADMIN_USERS_DIRECTORY_PERMISSIONS,
  SUPERADMIN_USERS_DIRECTORY_ROUTE_PREFIX,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-constants/superadmin-users-directory-constants.js';
import { SuperadminUsersDirectoryBulkWhatsappDispatchService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-services/superadmin-users-directory-bulk-whatsapp-dispatch.service.js';
import { SuperadminUsersDirectoryUserCreateService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-services/superadmin-users-directory-user-create.service.js';
import type { UsersDirectoryActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-types/superadmin-users-directory-types.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles('SUPERADMIN', 'PLATFORM_ADMIN')
@Controller(SUPERADMIN_USERS_DIRECTORY_ROUTE_PREFIX)
export class SuperadminUsersDirectoryCommandController {
  constructor(
    private readonly createService: SuperadminUsersDirectoryUserCreateService,
    private readonly whatsappService: SuperadminUsersDirectoryBulkWhatsappDispatchService,
  ) {}

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @Post()
  create(@Headers() headers: Record<string, string | undefined>, @Body() body: unknown) {
    return this.createService.create(this.extractActor(headers), body);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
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
