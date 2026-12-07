import { createUsersDirectoryCoreStubs } from '../../contracts/core-contracts.stub.ts';
import { SUPERADMIN_USERS_DIRECTORY_PERMISSIONS } from '../../directory-constants/superadmin-users-directory-constants.ts';
import { SuperadminUsersDirectoryRagMapper } from '../../directory-mappers/superadmin-users-directory-rag.mapper.ts';
import { SuperadminUsersDirectoryResponseMapper } from '../../directory-mappers/superadmin-users-directory-response.mapper.ts';
import { SuperadminUsersDirectorySearchRepository } from '../../directory-repositories/superadmin-users-directory-search.repository.ts';
import { SuperadminUsersDirectoryAuthorizationService } from '../../directory-services/superadmin-users-directory-authorization.service.ts';
import { SuperadminUsersDirectoryBulkWhatsappDispatchService } from '../../directory-services/superadmin-users-directory-bulk-whatsapp-dispatch.service.ts';
import { SuperadminUsersDirectoryUserCreateService } from '../../directory-services/superadmin-users-directory-user-create.service.ts';
import type { UsersDirectoryActorContext } from '../../directory-types/superadmin-users-directory-types.ts';
import { USERS_DIRECTORY_MOCK_SCENARIOS } from '../fixtures/mock-scenarios.ts';

export function createUsersDirectoryHarness() {
  const repository = new SuperadminUsersDirectorySearchRepository();
  repository.seed(USERS_DIRECTORY_MOCK_SCENARIOS);
  const stubs = createUsersDirectoryCoreStubs();
  const auth = new SuperadminUsersDirectoryAuthorizationService();
  const responseMapper = new SuperadminUsersDirectoryResponseMapper();
  const ragMapper = new SuperadminUsersDirectoryRagMapper();
  const userService = new SuperadminUsersDirectoryUserCreateService(
    auth,
    repository,
    responseMapper,
    ragMapper,
    stubs.audit,
  );
  const whatsappService = new SuperadminUsersDirectoryBulkWhatsappDispatchService(auth, repository);
  const actor: UsersDirectoryActorContext = {
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: Object.values(SUPERADMIN_USERS_DIRECTORY_PERMISSIONS),
    requestId: 'req-1',
  };
  return { userService, whatsappService, stubs, actor };
}
