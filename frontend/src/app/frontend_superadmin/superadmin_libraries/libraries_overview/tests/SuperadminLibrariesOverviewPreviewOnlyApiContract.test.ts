import { describe, expect, it } from 'vitest';
import { SUPERADMIN_LIBRARIES_OVERVIEW_API_CONTRACT_STATUS } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/api/superadmin_libraries_overview.api';
import { SUPERADMIN_LIBRARIES_OVERVIEW_API } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/config/superadmin_libraries_overview.url_config';
import {
  LibraryDirectoryRowResponseSchema,
  SUPERADMIN_LIBRARIES_IMPERSONATION_SCHEMA,
} from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/schemas/SuperadminLibrariesOverviewSchema';

describe('superadmin_libraries/libraries_overview live API contract', () => {
  it('exposes verified backend directory endpoints and response/impersonation schemas', () => {
    expect(SUPERADMIN_LIBRARIES_OVERVIEW_API_CONTRACT_STATUS.status).toBe('VERIFIED');
    expect(SUPERADMIN_LIBRARIES_OVERVIEW_API_CONTRACT_STATUS.networkCallsEnabled).toBe(true);
    expect(SUPERADMIN_LIBRARIES_OVERVIEW_API.list).toBe('/api/v1/superadmin/libraries/directory');
    expect(SUPERADMIN_LIBRARIES_OVERVIEW_API.setStatus('lib-1')).toBe('/api/v1/superadmin/libraries/directory/lib-1/status');
    expect(SUPERADMIN_LIBRARIES_OVERVIEW_API.impersonate('lib-1')).toBe('/api/v1/superadmin/libraries/directory/lib-1/impersonate');
    expect(
      LibraryDirectoryRowResponseSchema.safeParse({
        id: '33333333-3333-4333-8333-333333333301',
        code: 'APX01',
        name: 'Apex Hall',
        city: 'Delhi',
        status: 'ACTIVE',
        revision: 0,
      }).success,
    ).toBe(true);
    expect(
      SUPERADMIN_LIBRARIES_IMPERSONATION_SCHEMA.safeParse({
        reason: 'Diagnostics assistance',
        ticketRef: 'INC-1042',
      }).success,
    ).toBe(true);
  });
});
