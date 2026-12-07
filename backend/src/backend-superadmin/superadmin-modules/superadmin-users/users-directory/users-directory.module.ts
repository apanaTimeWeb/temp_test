import { Module } from '@nestjs/common';
import { SuperadminUsersDirectoryCommandController } from './directory-controllers/superadmin-users-directory-command.controller.ts';
import { SuperadminUsersDirectoryQueryController } from './directory-controllers/superadmin-users-directory-query.controller.ts';
import { SuperadminUsersDirectoryRagMapper } from './directory-mappers/superadmin-users-directory-rag.mapper.ts';
import { SuperadminUsersDirectoryResponseMapper } from './directory-mappers/superadmin-users-directory-response.mapper.ts';
import { SuperadminUsersDirectorySearchRepository } from './directory-repositories/superadmin-users-directory-search.repository.ts';
import { SuperadminUsersDirectoryAuthorizationService } from './directory-services/superadmin-users-directory-authorization.service.ts';
import { SuperadminUsersDirectoryBulkWhatsappDispatchService } from './directory-services/superadmin-users-directory-bulk-whatsapp-dispatch.service.ts';
import { SuperadminUsersDirectoryUserCreateService } from './directory-services/superadmin-users-directory-user-create.service.ts';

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
