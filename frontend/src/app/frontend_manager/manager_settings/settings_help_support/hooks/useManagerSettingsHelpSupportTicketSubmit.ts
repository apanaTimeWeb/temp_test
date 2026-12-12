import { createManagerHelpSupportTicket } from '@/app/frontend_manager/manager_settings/settings_help_support/api/manager_settings_help_support.api';
import type { ManagerSettingsHelpSupportTicketDraft } from '@/app/frontend_manager/manager_settings/settings_help_support/schemas/ManagerSettingsHelpSupportTicketDraftSchema';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { useCallback } from 'react';
import { toast } from 'sonner';

/** DATA FLOW: TicketForm -> useManagerSettingsHelpSupportTicketSubmit -> createManagerHelpSupportTicket API. */
export function useManagerSettingsHelpSupportTicketSubmit(onSuccess: () => void) {
  return useCallback(
    async (data: ManagerSettingsHelpSupportTicketDraft) => {
      let ticketCode = `TKT-${Date.now().toString().slice(-4)}`;
      if (!isFrontendDemoModeEnabled()) {
        try {
          const res = await createManagerHelpSupportTicket({
            branchId: '00000000-0000-4000-8000-000000000020',
            category: data.category,
            subject: data.subject,
            description: data.description,
            priority: data.priority,
          });
          if (!res.success) {
            toast.error(res.error || 'Failed to submit support ticket', { id: 'manager-support-ticket-submit-error' });
            return;
          }
          if (res.data && typeof res.data === 'object' && 'ticketNumber' in res.data) {
            ticketCode = String((res.data as Record<string, unknown>).ticketNumber || ticketCode);
          }
        } catch (err) {
          toast.error(err instanceof Error ? err.message : 'Failed to submit support ticket', { id: 'manager-support-ticket-submit-error' });
          return;
        }
      }
      toast.success(
        `Support ticket "${data.subject}" submitted successfully. Ticket ID: ${ticketCode}`,
        { id: 'manager-support-ticket-submit' }
      );
      onSuccess();
    },
    [onSuccess],
  );
}
