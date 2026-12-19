// RESPONSIBILITY: Verify users_directory live REST URL config, CSV PII masking, and Zod schemas.
// FLOW: Test runner -> superadmin_users/users_directory/tests/SuperadminUsersDirectoryPreviewOnlyApiContract.test.ts

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SUPERADMIN_USERS_DIRECTORY_API_CONTRACT_STATUS as contractStatus0 } from '@/app/frontend_superadmin/superadmin_users/users_directory/api/superadmin_users_directory.api';
import { SUPERADMIN_USERS_DIRECTORY_API } from '@/app/frontend_superadmin/superadmin_users/users_directory/config/superadmin_users_directory.url_config';
import { UsersDirectoryListEnvelopeSchema } from '@/app/frontend_superadmin/superadmin_users/users_directory/schemas/SuperadminUsersDirectorySchema';

const pageClient = readFileSync(
  resolve(
    process.cwd(),
    'src/app/frontend_superadmin/superadmin_users/users_directory/components/SuperadminUsersDirectoryPageClient.tsx',
  ),
  'utf8',
);
const exportUtils = readFileSync(
  resolve(
    process.cwd(),
    'src/app/frontend_superadmin/superadmin_users/users_directory/utils/SuperadminUsersDirectoryExportUtils.ts',
  ),
  'utf8',
);

describe('superadmin_users/users_directory live API contract', () => {
  it('exposes verified backend endpoints with live transport enabled', () => {
    expect(contractStatus0.status).toBe('VERIFIED');
    expect(contractStatus0.networkCallsEnabled).toBe(true);
    expect(SUPERADMIN_USERS_DIRECTORY_API.LIST).toBe('/api/v1/superadmin/users/directory');
  });

  it('masks email values before live CSV export serialization', () => {
    expect(pageClient).toContain('downloadSuperadminUsersCsv');
    expect(pageClient).toContain('superadmin_users_export.csv');
    expect(exportUtils).toContain('maskSensitiveData(user.email)');
    expect(exportUtils).toContain('formulaSafe');
    expect(exportUtils).toContain('URL.createObjectURL');
    expect(pageClient).not.toMatch(/\bfetch\s*\(/);
    expect(pageClient).not.toContain('axios.');
  });

  it('validates users directory list envelopes with Zod', () => {
    const parsed = UsersDirectoryListEnvelopeSchema.parse({
      items: [
        {
          id: 'usr-1',
          name: 'Aarav',
          username: 'aarav',
          email: 'aarav@example.com',
          role: 'Admin',
          branch: 'Main Branch',
          twoFactor: true,
          status: 'Active',
        },
      ],
      total: 1,
      page: 1,
      limit: 10,
    });
    expect(parsed.total).toBe(1);
    expect(parsed.items[0]?.role).toBe('Admin');
  });
});
