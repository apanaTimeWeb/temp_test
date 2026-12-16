// RESPONSIBILITY: Standalone test-only repository double & harness for users-directory unit tests.
// FLOW: unit tests -> users-directory.harness.ts -> explicit UsersDirectoryRepositoryPort double

import { createUsersDirectoryCoreStubs } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/contracts/core-contracts.stub.js';
import { SUPERADMIN_USERS_DIRECTORY_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-constants/superadmin-users-directory-constants.js';
import { computeUsersDirectoryKpiSummary } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-domain/superadmin-users-directory-read-model.domain.js';
import { SuperadminUsersDirectoryRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-mappers/superadmin-users-directory-rag.mapper.js';
import { SuperadminUsersDirectoryResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-mappers/superadmin-users-directory-response.mapper.js';
import { SuperadminUsersDirectoryAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-services/superadmin-users-directory-authorization.service.js';
import { SuperadminUsersDirectoryBulkWhatsappDispatchService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-services/superadmin-users-directory-bulk-whatsapp-dispatch.service.js';
import { SuperadminUsersDirectoryUserCreateService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-services/superadmin-users-directory-user-create.service.js';
import { USERS_DIRECTORY_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-tests/fixtures/superadmin-users-directory-mock-scenarios.js';

import type {
  SuperadminDirectoryUserRecord,
  UsersDirectoryActorContext,
  UsersDirectoryRepositoryPort,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-types/superadmin-users-directory-types.js';

function createRepositoryDouble(): UsersDirectoryRepositoryPort {
  const store = new Map<string, SuperadminDirectoryUserRecord>(
    USERS_DIRECTORY_MOCK_SCENARIOS.map((item) => [item.id, item]),
  );

  return {
    async allAsync() {
      return Array.from(store.values());
    },
    async findByIdAsync(id: string) {
      return store.get(id) ?? null;
    },
    async findByIdsAsync(ids: readonly string[]) {
      return ids.map((id) => store.get(id)).filter((u): u is SuperadminDirectoryUserRecord => Boolean(u));
    },
    async findByUsernameOrEmailAsync(username: string, email: string) {
      for (const u of store.values()) {
        if (
          u.username.toLowerCase() === username.toLowerCase() ||
          u.email.toLowerCase() === email.toLowerCase()
        ) {
          return u;
        }
      }
      return null;
    },
    async listAsync(filters) {
      const all = Array.from(store.values());
      const search = filters.search?.trim().toLowerCase() ?? '';
      const filtered = all.filter((u) => {
        if (search) {
          const hay = `${u.name} ${u.username} ${u.email} ${u.branch}`.toLowerCase();
          if (!hay.includes(search)) return false;
        }
        if (filters.role && filters.role.toLowerCase() !== 'all' && u.role !== filters.role) return false;
        if (filters.status && filters.status.toLowerCase() !== 'all' && u.status !== filters.status) return false;
        if (filters.twoFactor === 'enabled' && !u.twoFactor) return false;
        if (filters.twoFactor === 'disabled' && u.twoFactor) return false;
        if (filters.branch && filters.branch.toLowerCase() !== 'all' && u.branch.toLowerCase() !== filters.branch.toLowerCase()) {
          return false;
        }
        return true;
      });
      const start = (filters.page - 1) * filters.limit;
      return {
        items: filtered.slice(start, start + filters.limit),
        total: filtered.length,
        page: filters.page,
        limit: filters.limit,
        summary: computeUsersDirectoryKpiSummary(all),
      };
    },
    async saveWithAuditAsync({ record }) {
      store.set(record.id, record);
    },
    async updateByIdAsync(id, patch) {
      const existing = store.get(id);
      if (!existing) return undefined;
      const updated = Object.freeze({ ...existing, ...patch, updatedAt: new Date().toISOString() });
      store.set(id, updated);
      return updated;
    },
    async softDeleteByIdAsync(id) {
      const existing = store.get(id);
      if (!existing) return undefined;
      store.delete(id);
      return existing;
    },
    async recordWhatsappDispatchAsync() {},
    async listLibrariesAsync() {
      return [];
    },
  };
}

export function createUsersDirectoryHarness() {
  const repository = createRepositoryDouble();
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
