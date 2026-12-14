import { MANAGER_CRM_QUERY_KEYS } from '@/app/frontend_manager/manager_members/members_enquiries/api/manager_members_enquiries.query_keys';
import { describe, expect, it } from 'vitest';

describe('MANAGER_CRM_QUERY_KEYS', () => {
  it('isolates enquiries and detail keys by tenantId, branchId, and userId', () => {
    const scopeA = { tenantId: 'lib-1', branchId: 'br-1', userId: 'mgr-1' };
    const scopeB = { tenantId: 'lib-2', branchId: 'br-1', userId: 'mgr-1' };

    expect(MANAGER_CRM_QUERY_KEYS.enquiries(scopeA)).not.toEqual(MANAGER_CRM_QUERY_KEYS.enquiries(scopeB));
    expect(MANAGER_CRM_QUERY_KEYS.enquiry('enq-1', scopeA)).not.toEqual(MANAGER_CRM_QUERY_KEYS.enquiry('enq-2', scopeA));
  });
});
