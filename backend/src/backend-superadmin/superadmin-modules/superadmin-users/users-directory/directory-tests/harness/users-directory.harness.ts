// RESPONSIBILITY: Standalone harness for users-directory (offline test execution).
// FLOW: unit tests -> users-directory.harness.ts -> seeded in-memory state

import { createUsersDirectoryCoreStubs } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/contracts/core-contracts.stub.js';
import { SUPERADMIN_USERS_DIRECTORY_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-constants/superadmin-users-directory-constants.js';
import { SuperadminUsersDirectoryRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-mappers/superadmin-users-directory-rag.mapper.js';
import { SuperadminUsersDirectoryResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-mappers/superadmin-users-directory-response.mapper.js';
import { SuperadminUsersDirectorySearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-repositories/superadmin-users-directory-search.repository.js';
import { SuperadminUsersDirectoryAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-services/superadmin-users-directory-authorization.service.js';
import { SuperadminUsersDirectoryBulkWhatsappDispatchService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-services/superadmin-users-directory-bulk-whatsapp-dispatch.service.js';
import { SuperadminUsersDirectoryUserCreateService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-services/superadmin-users-directory-user-create.service.js';
import { USERS_DIRECTORY_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-tests/fixtures/superadmin-users-directory-mock-scenarios.js';

import type { UsersDirectoryActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-types/superadmin-users-directory-types.js';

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
