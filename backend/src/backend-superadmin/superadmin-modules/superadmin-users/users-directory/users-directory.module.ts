// RESPONSIBILITY: NestJS module wiring for users-directory with SuperadminCoreModule and explicit factory DI.
// FLOW: superadmin domain aggregator module -> UsersDirectoryModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminCoreModule } from '@/backend-superadmin/superadmin-core/superadmin-core.module.js';
import { SuperadminUsersDirectoryCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-controllers/superadmin-users-directory-command.controller.js';
import { SuperadminUsersDirectoryQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-controllers/superadmin-users-directory-query.controller.js';
import { SuperadminUsersDirectorySecurityController } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-controllers/superadmin-users-directory-security.controller.js';
import { SuperadminUsersDirectoryRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-mappers/superadmin-users-directory-rag.mapper.js';
import { SuperadminUsersDirectoryResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-mappers/superadmin-users-directory-response.mapper.js';
import { SuperadminUsersDirectorySearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-repositories/superadmin-users-directory-search.repository.js';
import { SuperadminUsersDirectorySecurityRepository } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-repositories/superadmin-users-directory-security.repository.js';
import { SuperadminUsersDirectoryAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-services/superadmin-users-directory-authorization.service.js';
import { SuperadminUsersDirectoryBulkWhatsappDispatchService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-services/superadmin-users-directory-bulk-whatsapp-dispatch.service.js';
import { SuperadminUsersDirectorySecurityService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-services/superadmin-users-directory-security.service.js';
import { SuperadminUsersDirectoryUserCreateService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-services/superadmin-users-directory-user-create.service.js';

@Module({
  imports: [SuperadminCoreModule],
  controllers: [
    SuperadminUsersDirectoryQueryController,
    SuperadminUsersDirectoryCommandController,
    SuperadminUsersDirectorySecurityController,
  ],
  providers: [
    SuperadminUsersDirectorySearchRepository,
    SuperadminUsersDirectorySecurityRepository,
    SuperadminUsersDirectoryResponseMapper,
    SuperadminUsersDirectoryRagMapper,
    SuperadminUsersDirectoryAuthorizationService,
    {
      provide: SuperadminUsersDirectoryUserCreateService,
      useFactory: (
        auth: SuperadminUsersDirectoryAuthorizationService,
        repo: SuperadminUsersDirectorySearchRepository,
        responseMapper: SuperadminUsersDirectoryResponseMapper,
        ragMapper: SuperadminUsersDirectoryRagMapper,
      ) => new SuperadminUsersDirectoryUserCreateService(auth, repo, responseMapper, ragMapper),
      inject: [
        SuperadminUsersDirectoryAuthorizationService,
        SuperadminUsersDirectorySearchRepository,
        SuperadminUsersDirectoryResponseMapper,
        SuperadminUsersDirectoryRagMapper,
      ],
    },
    {
      provide: SuperadminUsersDirectoryBulkWhatsappDispatchService,
      useFactory: (
        auth: SuperadminUsersDirectoryAuthorizationService,
        repo: SuperadminUsersDirectorySearchRepository,
      ) => new SuperadminUsersDirectoryBulkWhatsappDispatchService(auth, repo),
      inject: [
        SuperadminUsersDirectoryAuthorizationService,
        SuperadminUsersDirectorySearchRepository,
      ],
    },
    {
      provide: SuperadminUsersDirectorySecurityService,
      useFactory: (
        auth: SuperadminUsersDirectoryAuthorizationService,
        repo: SuperadminUsersDirectorySecurityRepository,
      ) => new SuperadminUsersDirectorySecurityService(auth, repo),
      inject: [
        SuperadminUsersDirectoryAuthorizationService,
        SuperadminUsersDirectorySecurityRepository,
      ],
    },
  ],
  exports: [
    SuperadminUsersDirectoryUserCreateService,
    SuperadminUsersDirectorySearchRepository,
  ],
})
export class UsersDirectoryModule {}
