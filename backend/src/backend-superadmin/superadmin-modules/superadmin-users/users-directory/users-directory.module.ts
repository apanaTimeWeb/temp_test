// RESPONSIBILITY: NestJS module wiring for users-directory: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> UsersDirectoryModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminUsersDirectoryCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-controllers/superadmin-users-directory-command.controller.js';
import { SuperadminUsersDirectoryQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-controllers/superadmin-users-directory-query.controller.js';
import { SuperadminUsersDirectoryRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-mappers/superadmin-users-directory-rag.mapper.js';
import { SuperadminUsersDirectoryResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-mappers/superadmin-users-directory-response.mapper.js';
import { SuperadminUsersDirectorySearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-repositories/superadmin-users-directory-search.repository.js';
import { SuperadminUsersDirectoryAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-services/superadmin-users-directory-authorization.service.js';
import { SuperadminUsersDirectoryBulkWhatsappDispatchService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-services/superadmin-users-directory-bulk-whatsapp-dispatch.service.js';
import { SuperadminUsersDirectoryUserCreateService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-services/superadmin-users-directory-user-create.service.js';

@Module({
  controllers: [
    SuperadminUsersDirectoryQueryController,
    SuperadminUsersDirectoryCommandController,
  ],
  providers: [
    SuperadminUsersDirectorySearchRepository,
    SuperadminUsersDirectoryResponseMapper,
    SuperadminUsersDirectoryRagMapper,
    SuperadminUsersDirectoryAuthorizationService,
    SuperadminUsersDirectoryUserCreateService,
    SuperadminUsersDirectoryBulkWhatsappDispatchService,
  ],
  exports: [
    SuperadminUsersDirectoryUserCreateService,
    SuperadminUsersDirectorySearchRepository,
  ],
})
export class UsersDirectoryModule {}
