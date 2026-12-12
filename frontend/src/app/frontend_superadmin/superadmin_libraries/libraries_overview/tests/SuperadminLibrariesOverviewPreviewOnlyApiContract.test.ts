import { describe, expect, it } from 'vitest';
import { SUPERADMIN_LIBRARIES_OVERVIEW_API_CONTRACT_STATUS } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/api/superadmin_libraries_overview.api';
import { SUPERADMIN_LIBRARIES_OVERVIEW_API } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/config/superadmin_libraries_overview.url_config';

describe('superadmin_libraries/libraries_overview live API contract', () => {
  it('exposes verified backend directory endpoints', () => {
    expect(SUPERADMIN_LIBRARIES_OVERVIEW_API_CONTRACT_STATUS.status).toBe('VERIFIED');
    expect(SUPERADMIN_LIBRARIES_OVERVIEW_API_CONTRACT_STATUS.networkCallsEnabled).toBe(true);
    expect(SUPERADMIN_LIBRARIES_OVERVIEW_API.list).toBe('/api/v1/superadmin/libraries/directory');
    expect(SUPERADMIN_LIBRARIES_OVERVIEW_API.setStatus('lib-1')).toBe('/api/v1/superadmin/libraries/directory/lib-1/status');
  });
});
