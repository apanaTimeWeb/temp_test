import { describe, expect, it } from 'vitest';
import { SUPERADMIN_BILLING_INVOICES_API_CONTRACT_STATUS } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/api/superadmin_billing_invoices.api';
import { SUPERADMIN_BILLING_INVOICES_API } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/config/superadmin_billing_invoices.url_config';

describe('superadmin_billing/billing_invoices live API contract', () => {
  it('exposes verified backend billing invoice endpoints', () => {
    expect(SUPERADMIN_BILLING_INVOICES_API_CONTRACT_STATUS.status).toBe('VERIFIED');
    expect(SUPERADMIN_BILLING_INVOICES_API_CONTRACT_STATUS.networkCallsEnabled).toBe(true);
    expect(SUPERADMIN_BILLING_INVOICES_API.list).toBe('/api/v1/superadmin/billing/invoices');
    expect(SUPERADMIN_BILLING_INVOICES_API.creditNotes).toBe('/api/v1/superadmin/billing/invoices/credit-notes');
  });
});
