// RESPONSIBILITY: Define source-level test coverage for support tickets using declared fixtures/contracts.
// FLOW: Test runner -> superadmin_support/support_tickets/tests/SuperadminSupportTicketsPreviewOnlyApiContract.test.ts -> assertions.
import { SUPERADMINSUPPORTTICKETSOVERVIEW_API_CONTRACT_STATUS as contractStatus0 } from '@/app/frontend_superadmin/superadmin_support/support_tickets/api/superadmin_support_tickets_overview.api';
import { SUPERADMIN_SUPPORT_TICKETS_API } from '@/app/frontend_superadmin/superadmin_support/support_tickets/config/superadmin_support_tickets.url_config';
import { describe, expect, it } from 'vitest';

describe('superadmin_support/support_tickets live API contract', () => {
  it('exposes verified backend endpoints with live transport enabled', () => {
    expect(contractStatus0.status).toBe('VERIFIED');
    expect(contractStatus0.networkCallsEnabled).toBe(true);
    expect(SUPERADMIN_SUPPORT_TICKETS_API.LIST).toBe('/api/v1/superadmin/support/tickets');
  });
});
