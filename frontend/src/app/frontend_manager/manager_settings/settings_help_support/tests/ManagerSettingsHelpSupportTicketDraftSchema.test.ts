import { managerHelpSupportTicketDraftSchema } from '@/app/frontend_manager/manager_settings/settings_help_support/schemas/ManagerSettingsHelpSupportTicketDraftSchema';
import { describe, expect, it } from 'vitest';

const validDraft = { category: 'billing', subject: 'Payment issue', description: 'The payment receipt is missing.', priority: 'Medium' };

describe('managerHelpSupportTicketDraftSchema', () => {
  it('accepts a complete draft including Urgent priority and DTO-aligned lengths', () => {
    expect(managerHelpSupportTicketDraftSchema.safeParse(validDraft).success).toBe(true);
    expect(managerHelpSupportTicketDraftSchema.safeParse({ ...validDraft, priority: 'Urgent', subject: 's'.repeat(180), description: 'd'.repeat(2000) }).success).toBe(true);
  });

  it('rejects empty fields, lengths above BE DTO max, and unsupported enums', () => {
    expect(managerHelpSupportTicketDraftSchema.safeParse({ ...validDraft, subject: ' ' }).success).toBe(false);
    expect(managerHelpSupportTicketDraftSchema.safeParse({ ...validDraft, description: '' }).success).toBe(false);
    expect(managerHelpSupportTicketDraftSchema.safeParse({ ...validDraft, subject: 's'.repeat(181) }).success).toBe(false);
    expect(managerHelpSupportTicketDraftSchema.safeParse({ ...validDraft, description: 'd'.repeat(2001) }).success).toBe(false);
    expect(managerHelpSupportTicketDraftSchema.safeParse({ ...validDraft, priority: 'Critical' }).success).toBe(false);
  });
});
