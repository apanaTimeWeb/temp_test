/* @vitest-environment jsdom */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import SuperadminSupportTicketsOverviewDetailPanel from '@/app/frontend_superadmin/superadmin_support/support_tickets/components/SuperadminSupportTicketsOverviewDetailPanel';
import { SUPERADMIN_SUPPORT_TICKETS_FIXTURES } from '@/app/frontend_superadmin/superadmin_support/support_tickets/mocks/fixtures/SuperadminSupportTicketsOverviewMockFixtures';

const mocks = vi.hoisted(() => ({ confirm: vi.fn() }));
vi.mock('@/app/frontend_superadmin/superadmin_support/support_tickets/hooks/useSuperadminSupportTicketsOverviewConfirm', () => ({
  useSuperadminSupportTicketsOverviewConfirm: () => mocks.confirm,
}));
vi.mock('@/app/frontend_superadmin/superadmin_support/support_tickets/api/superadmin_support_tickets_overview.api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/app/frontend_superadmin/superadmin_support/support_tickets/api/superadmin_support_tickets_overview.api')>();
  return {
    ...actual,
    fetchSupportTicketAgents: vi.fn().mockResolvedValue([
      { id: 'agent-1', displayName: 'Superadmin Owner', email: 'owner@smartlibrary.com', roleName: 'superadmin' },
    ]),
  };
});

const messages = { SUPERADMIN_SUPPORT_TICKETS: { COPY: {
  UNSAVED_CHANGES_WARNING: 'Unsaved changes', TABLE_ARIA_LABEL: 'Tickets', ASSIGNEE: 'Assignee', PRIORITY: 'Priority', SUPPORT_AGENT: 'Support agent', S: 'S',
  WE_ARE_LOOKING_INTO_THIS_ISSUE_RIGHT_NOW_COULD_YOU_PLEASE_CONFIRM_IF_THIS_HAPPENS_ON_MOBILE_APP_AS_WELL: 'We are looking into this issue. Does it happen on mobile too?', CLOSE_TICKET_DETAILS: 'Close details',
  STATUS_OPEN: 'Open', STATUS_IN_PROGRESS: 'In progress', STATUS_RESOLVED: 'Resolved', SLA_BREACH: 'SLA breach',
  OPENED: 'Opened', AGO: 'ago', CATEGORY_BILLING: 'Billing', CATEGORY_BUG: 'Bug', CATEGORY_ACCOUNT: 'Account', CATEGORY_GENERAL: 'General', CATEGORY_SUPPORT: 'Support', CATEGORY_OTHER: 'Other',
  ASSIGNEE_UNASSIGNED: 'Unassigned', PRIORITY_HIGH: 'High', PRIORITY_MEDIUM: 'Medium', PRIORITY_LOW: 'Low', UPDATE_STATUS: 'Update status',
  OPEN: 'Open', IN_PROGRESS: 'In progress', RESOLVED: 'Resolved',
  PUBLIC_REPLY: 'Public reply', INTERNAL_NOTE_HIDDEN: 'Internal note',
  INTERNAL_NOTE_TEXT: 'Internal note', PUBLIC_REPLY_TEXT: 'Public reply', TYPE_PRIVATE_NOTE_PLACEHOLDER: 'Private note', TYPE_REPLY_TO_TENANT_PLACEHOLDER: 'Reply',
  ADD_NOTE: 'Add note', SEND_REPLY: 'Send reply', ATTACH_FILE_UNAVAILABLE: 'Attachment unavailable',
  ESCALATE_TICKET: 'Escalate Ticket', RESOLVE_TICKET: 'Resolve Ticket', REOPEN_TICKET: 'Reopen Ticket',
  ATTACHMENTS: 'Attachments', INTERNAL_NOTES: 'Internal Notes', CONVERSATION_HISTORY: 'Conversation History',
  SLA_TRACKING: 'SLA Tracking', PRIVACY_SHIELD: 'Member Privacy Shield', TIME_LIMITED_ACCESS: 'Time-Limited Support Access',
  GRANT_ACCESS: 'Grant Access', REVOKE_ACCESS: 'Revoke Access', STATUS_ESCALATED: 'Escalated',
  STATUS_CLOSED: 'Closed', STATUS_REOPENED: 'Reopened', PRIORITY_URGENT: 'Urgent',
  CATEGORY_TECHNICAL_ISSUE: 'Technical issue', CATEGORY_BILLING_ISSUE: 'Billing issue',
  CATEGORY_BRANCH_CREATION_REQUEST: 'Branch creation request', CATEGORY_PLAN_UPGRADE_REQUEST: 'Plan upgrade request',
  CATEGORY_ACCOUNT_ACCESS_ISSUE: 'Account access issue', CATEGORY_DATA_CORRECTION_REQUEST: 'Data correction request',
  CATEGORY_FEATURE_REQUEST: 'Feature request', CATEGORY_BUG_REPORT: 'Bug report',
  CATEGORY_SECURITY_COMPLAINT: 'Security complaint', ESCALATION_DETAILS: 'Escalation Details',
  RESOLUTION_DETAILS: 'Resolution Details', DOWNLOAD_FILE: 'Download', UPLOAD_ATTACHMENT: 'Upload Attachment',
  APPLY_LOCAL_PREVIEW_CHANGES: 'Save Changes',
} } };

function renderPanel() {
  const ticket = SUPERADMIN_SUPPORT_TICKETS_FIXTURES[0];
  if (!ticket) throw new Error('Expected a support ticket fixture');
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <NextIntlClientProvider locale="en" messages={messages}>
        <SuperadminSupportTicketsOverviewDetailPanel tkt={ticket} onClose={vi.fn()} onSave={vi.fn()} />
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
}

describe('support ticket detail panel focus and responsive contract', () => {
  beforeEach(() => { mocks.confirm.mockReset().mockResolvedValue(false); });

  it('keeps the focus listener stable while editing and exposes the responsive modal structure', () => {
    const addSpy = vi.spyOn(document, 'addEventListener');
    const removeSpy = vi.spyOn(document, 'removeEventListener');
    renderPanel();
    const initialKeydownAdds = addSpy.mock.calls.filter(([type]) => type === 'keydown').length;
    fireEvent.change(screen.getByLabelText('Priority'), { target: { value: 'Urgent' } });
    expect(screen.getByLabelText('Ticket Assignee')).toBeTruthy();
    const afterEditKeydownAdds = addSpy.mock.calls.filter(([type]) => type === 'keydown').length;
    expect(afterEditKeydownAdds).toBe(initialKeydownAdds);
    expect(removeSpy.mock.calls.filter(([type]) => type === 'keydown')).toHaveLength(0);
    const dialog = screen.getByRole('dialog');
    expect(dialog.className).toContain('sa-detail-panel-dvh');
    expect(dialog.querySelector('[class*="grid-cols-1"][class*="sm:grid-cols-2"][class*="lg:grid-cols-3"]')).toBeTruthy();
    addSpy.mockRestore();
    removeSpy.mockRestore();
  });
});
