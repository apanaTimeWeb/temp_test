import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  SUPERADMIN_USERS_DIRECTORY_API,
  SUPERADMIN_USERS_DIRECTORY_ROUTES,
} from '@/app/frontend_superadmin/superadmin_users/users_directory/config/superadmin_users_directory.url_config';
import { SUPERADMIN_USERS_DIRECTORY_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_users/users_directory/api/superadmin_users_directory.query_keys';
import {
  buildDirectorySummary,
  unwrapDirectoryEnvelope,
} from '@/app/frontend_superadmin/superadmin_users/users_directory/utils/SuperadminUsersDirectoryEnvelope';

const root = resolve(process.cwd(), 'src/app/frontend_superadmin/superadmin_users/users_directory');
const read = (rel: string) => readFileSync(resolve(root, rel), 'utf8');

describe('users_directory audit regressions', () => {
  it('enforces Rule 11 two-export url_config and encodes dynamic path params', () => {
    const urlConfigSrc = read('config/superadmin_users_directory.url_config.ts');
    const exports = urlConfigSrc.match(/^export\s+const\s+\w+/gm) ?? [];
    expect(exports).toHaveLength(2);
    expect(SUPERADMIN_USERS_DIRECTORY_ROUTES.SUPERADMIN_NAVIGATION_ROUTES.users_roles_permissions).toBe(
      '/superadmin/superadmin_users/users_roles_permissions',
    );
    expect(SUPERADMIN_USERS_DIRECTORY_API.UPDATE('a/b')).toBe('/api/v1/superadmin/users/directory/a%2Fb');
    expect(SUPERADMIN_USERS_DIRECTORY_API.UPDATE_STATUS('a/b')).toBe('/api/v1/superadmin/users/directory/a%2Fb/status');
    expect(SUPERADMIN_USERS_DIRECTORY_API.DELETE('a/b')).toBe('/api/v1/superadmin/users/directory/a%2Fb');
  });

  it('removes cross-imports, barrel re-exports, z-50 hazards, and unsafe motion', () => {
    const contentSrc = read('components/SuperadminUsersDirectoryContent.tsx');
    const loadingSrc = read('loading.tsx');
    const exportSrc = read('utils/SuperadminUsersDirectoryExportUtils.ts');
    const modalSrc = read('components/SuperadminUsersDirectoryModal.tsx');
    const waSrc = read('components/SuperadminUsersBulkWhatsAppModal.tsx');
    const heroSrc = read('components/SuperadminUsersDirectoryHeroControls.tsx');
    const notFoundSrc = read('not-found.tsx');

    expect(contentSrc).not.toContain('SuperadminTablePagination');
    expect(contentSrc).toContain('SuperadminUsersDirectoryPagination');
    expect(loadingSrc).not.toContain('SuperadminPageLoader');
    expect(exportSrc).not.toContain('export { printSuperadminUsersRoster }');
    expect(modalSrc).toContain('z-30');
    expect(modalSrc).not.toContain('z-50');
    expect(modalSrc).toContain('motion-safe:active:scale-95');
    expect(waSrc).toContain('z-30');
    expect(waSrc).not.toContain('z-50');
    expect(heroSrc).toContain('motion-safe:animate-spin');
    expect(notFoundSrc).toContain('motion-safe:active:scale-95');
    expect(notFoundSrc).not.toMatch(/(?<!text-)text-secondary/);
  });

  it('enforces scoped query keys, 300ms search debounce, formula-safe CSV, and section boundaries', () => {
    const scope = { tenantId: 't-1', branchId: 'b-1', userId: 'u-1' };
    expect(SUPERADMIN_USERS_DIRECTORY_QUERY_KEYS.scopedList(scope, { page: 1 })).toEqual([
      'superadmin',
      'superadmin_users',
      'users_directory',
      't-1',
      'b-1',
      'u-1',
      'list',
      { page: 1 },
    ]);
    expect(unwrapDirectoryEnvelope({ success: true, data: [{ id: '1' }] })).toEqual([{ id: '1' }]);
    expect(() => unwrapDirectoryEnvelope({ success: false, message: 'Boom' })).toThrow('Users directory request failed');
    expect(buildDirectorySummary([]).totalUsers).toBe(0);

    const envSrc = read('utils/SuperadminUsersDirectoryEnvelope.ts');
    const dataSrc = read('hooks/useSuperadminUsersDirectoryData.ts');
    const pageClientSrc = read('components/SuperadminUsersDirectoryPageClient.tsx');
    const exportSrc = read('utils/SuperadminUsersDirectoryExportUtils.ts');
    const printSrc = read('utils/SuperadminUsersDirectoryPrintUtils.ts');
    const contentSrc = read('components/SuperadminUsersDirectoryContent.tsx');
    const pagSrc = read('components/SuperadminUsersDirectoryPagination.tsx');
    const boundarySrc = read('components/SuperadminUsersDirectorySectionBoundary.tsx');
    const notFoundSrc = read('not-found.tsx');

    expect(envSrc).not.toContain('obj.message');
    expect(dataSrc).not.toContain('directoryQuery.error.message');
    expect(dataSrc).toContain('USERS_DIRECTORY_LOAD_ERROR');
    expect(dataSrc).toContain('300');
    expect(dataSrc).toContain('scopedList');
    expect(pageClientSrc).toContain('downloadSuperadminUsersCsv');
    expect(pageClientSrc).toContain('SuperadminUsersDirectorySectionBoundary');
    expect(pageClientSrc).toContain('min-h-11');
    expect(pageClientSrc).not.toContain('Password reset link dispatched');
    expect(exportSrc).toContain('escapeExcelHtml');
    expect(exportSrc).toContain('<th scope="col">');
    expect(printSrc).toContain('&#39;');
    expect((printSrc.match(/<th scope="col"/g) ?? []).length).toBe(9);
    expect((contentSrc.match(/<th scope="col"/g) ?? []).length).toBe(4);
    expect(pagSrc).toContain('min-h-11');
    expect(boundarySrc).toContain('min-h-11');
    expect(notFoundSrc).toContain('min-h-11');
  });
});
