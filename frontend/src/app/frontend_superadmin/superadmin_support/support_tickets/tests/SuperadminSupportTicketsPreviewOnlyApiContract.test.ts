// RESPONSIBILITY: Verify support_tickets URL API contract boundaries and Zod schema contracts.
// FLOW: Test runner -> superadmin_support/support_tickets/tests/SuperadminSupportTicketsPreviewOnlyApiContract.test.ts

import { describe, expect, it } from 'vitest';
import { SUPERADMIN_SUPPORT_TICKETS_API } from '@/app/frontend_superadmin/superadmin_support/support_tickets/config/superadmin_support_tickets.url_config';
import { SUPERADMINSUPPORTTICKETSOVERVIEW_API_CONTRACT_STATUS } from '@/app/frontend_superadmin/superadmin_support/support_tickets/api/superadmin_support_tickets_overview.api';
import {
  SupportTicketCreatePayloadSchema,
  SupportTicketsListResponseSchema,
  SupportTicketTransitionPayloadSchema,
} from '@/app/frontend_superadmin/superadmin_support/support_tickets/schemas/SuperadminSupportTicketsSchema';

describe('support_tickets API contract', () => {
  it('declares live REST endpoints under /api/v1/superadmin/support/tickets', () => {
    expect(SUPERADMINSUPPORTTICKETSOVERVIEW_API_CONTRACT_STATUS.status).toBe('VERIFIED');
    expect(SUPERADMINSUPPORTTICKETSOVERVIEW_API_CONTRACT_STATUS.networkCallsEnabled).toBe(true);
    expect(SUPERADMIN_SUPPORT_TICKETS_API.LIST).toBe('/api/v1/superadmin/support/tickets');
    expect(SUPERADMIN_SUPPORT_TICKETS_API.CREATE).toBe('/api/v1/superadmin/support/tickets');
    expect(SUPERADMIN_SUPPORT_TICKETS_API.TRANSITION('TKT-101')).toBe('/api/v1/superadmin/support/tickets/TKT-101/transition');
  });

  it('validates list, create, and transition payloads with Zod', () => {
    const parsedList = SupportTicketsListResponseSchema.parse({
      total: 1,
      page: 1,
      limit: 10,
      summary: { total: 1, openCount: 1, slaBreachCount: 0, resolvedCount: 0 },
      items: [{ id: 'TKT-101', subject: 'Billing sync' }],
    });
    expect(parsedList.total).toBe(1);
    expect(parsedList.summary?.openCount).toBe(1);

    const parsedCreate = SupportTicketCreatePayloadSchema.parse({
      libraryId: 'lib-1',
      tenantName: 'Central Knowledge Hub',
      category: 'Technical issue',
      priority: 'High',
      subject: 'Biometric sync delay',
    });
    expect(parsedCreate.priority).toBe('High');

    const parsedTransition = SupportTicketTransitionPayloadSchema.parse({
      status: 'Resolved',
      assignedTo: 'ops-1',
      resolutionNotes: 'Synced webhook token.',
    });
    expect(parsedTransition.status).toBe('Resolved');
  });
});
