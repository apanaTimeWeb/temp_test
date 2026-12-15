import { createManagerHelpSupportTicket } from '@/app/frontend_manager/manager_settings/settings_help_support/api/manager_settings_help_support.api';
import { MANAGER_SETTINGS_HELP_SUPPORT_QUERY_KEYS } from '@/app/frontend_manager/manager_settings/settings_help_support/api/manager_settings_help_support.query_keys';
import type { ManagerSettingsHelpSupportTicketDraft } from '@/app/frontend_manager/manager_settings/settings_help_support/schemas/ManagerSettingsHelpSupportTicketDraftSchema';
import { createIdempotencyKey } from '@/lib/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef } from 'react';
import { toast } from 'sonner';

/** DATA FLOW: TicketForm -> useManagerSettingsHelpSupportTicketSubmit (TanStack Query v5) -> createManagerHelpSupportTicket API. */
export function useManagerSettingsHelpSupportTicketSubmit(
  onSuccess: () => void,
  libraryId?: string,
) {
  const queryClient = useQueryClient();
  const submitKeyRef = useRef<string | null>(null);

  const mutation = useMutation({
    mutationFn: async (data: ManagerSettingsHelpSupportTicketDraft) => {
      const key = submitKeyRef.current ?? createIdempotencyKey();
      submitKeyRef.current = key;
      const res = await createManagerHelpSupportTicket(
        {
          ...(libraryId ? { branchId: libraryId } : {}),
          category: data.category,
          subject: data.subject,
          description: data.description,
          priority: data.priority,
        },
        key,
      );
      if (!res.success) {
        throw new Error(res.message || 'Failed to submit support ticket');
      }
      return { resData: res.data, subject: data.subject };
    },
    onSuccess: ({ resData, subject }) => {
      submitKeyRef.current = null;
      void queryClient.invalidateQueries({
        queryKey: MANAGER_SETTINGS_HELP_SUPPORT_QUERY_KEYS.all,
      });
      const fallbackCode = `TKT-${Date.now().toString().slice(-4)}`;
      const ticketCode =
        resData && typeof resData === 'object'
          ? String(
              ('ticketCode' in resData ? resData.ticketCode : undefined) ||
                ('ticketNumber' in resData ? resData.ticketNumber : undefined) ||
                fallbackCode,
            )
          : fallbackCode;
      toast.success(
        `Support ticket "${subject}" submitted successfully. Ticket ID: ${ticketCode}`,
        { id: 'manager-support-ticket-submit' },
      );
      onSuccess();
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to submit support ticket', {
        id: 'manager-support-ticket-submit-error',
      });
    },
  });

  return useCallback(
    async (data: ManagerSettingsHelpSupportTicketDraft) => {
      try {
        submitKeyRef.current = createIdempotencyKey();
        await mutation.mutateAsync(data);
      } catch {
        // Error surfaced via onError toast
      }
    },
    [mutation],
  );
}
