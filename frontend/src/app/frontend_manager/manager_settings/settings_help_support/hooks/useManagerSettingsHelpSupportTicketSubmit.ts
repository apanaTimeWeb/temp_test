import {
  createManagerHelpSupportTicket,
  uploadManagerHelpSupportAttachment,
} from '@/app/frontend_manager/manager_settings/settings_help_support/api/manager_settings_help_support.api';
import { MANAGER_SETTINGS_HELP_SUPPORT_QUERY_KEYS } from '@/app/frontend_manager/manager_settings/settings_help_support/api/manager_settings_help_support.query_keys';
import type { ManagerSettingsHelpSupportTicketDraft } from '@/app/frontend_manager/manager_settings/settings_help_support/schemas/ManagerSettingsHelpSupportTicketDraftSchema';
import {
  HelpSupportApiError,
  nextHelpSupportIdempotencyKey,
  resolveHelpSupportErrorKey,
} from '@/app/frontend_manager/manager_settings/settings_help_support/utils/ManagerSettingsHelpSupportFormatting';
import { createIdempotencyKey } from '@/lib/api';
import { logger } from '@/lib/logger';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useRef } from 'react';
import { toast } from 'sonner';

/** DATA FLOW: TicketForm -> useManagerSettingsHelpSupportTicketSubmit (TanStack Query v5) -> createManagerHelpSupportTicket API. */
export function useManagerSettingsHelpSupportTicketSubmit(
  onSuccess: () => void,
  libraryId?: string,
) {
  const tErrors = useTranslations('manager.manager_help_support.errors');
  const queryClient = useQueryClient();
  const submitKeyRef = useRef<{ fp: string; key: string } | null>(null);

  const mutation = useMutation({
    mutationFn: async ({ data, attachment }: { data: ManagerSettingsHelpSupportTicketDraft; attachment?: File | null }) => {
      const body = {
        ...(libraryId ? { branchId: libraryId } : {}),
        category: data.category,
        subject: data.subject,
        description: data.description,
        priority: data.priority,
      };
      const res = await createManagerHelpSupportTicket(body, nextHelpSupportIdempotencyKey(submitKeyRef, JSON.stringify(body), createIdempotencyKey));
      if (!res.success) {
        logger.warn('Support ticket submission failed', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
        throw new HelpSupportApiError('Failed to submit support ticket', res.statusCode, res.errorCode);
      }

      let attachmentFailed = false;
      const createdId = res.data && typeof res.data === 'object' && 'id' in res.data ? String(res.data.id ?? '') : '';
      if (attachment && createdId) {
        const uploadRes = await uploadManagerHelpSupportAttachment(createdId, attachment, createIdempotencyKey());
        if (!uploadRes.success) {
          attachmentFailed = true;
          logger.warn('Support ticket attachment upload failed', { errorCode: uploadRes.errorCode, statusCode: uploadRes.statusCode, requestId: uploadRes.requestId });
        }
      }
      return { resData: res.data, subject: data.subject, attachmentUploaded: Boolean(attachment && createdId && !attachmentFailed), attachmentFailed };
    },
    onSuccess: ({ resData, subject, attachmentUploaded, attachmentFailed }) => {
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
      if (attachmentFailed) {
        toast.warning(
          `Ticket "${subject}" (${ticketCode}) saved, but the attachment could not be uploaded.`,
          { id: 'manager-support-ticket-submit' },
        );
      } else {
        toast.success(
          `Support ticket "${subject}" submitted successfully${attachmentUploaded ? ' with attachment' : ''}. Ticket ID: ${ticketCode}`,
          { id: 'manager-support-ticket-submit' },
        );
      }
      onSuccess();
    },
    onError: (err) => {
      const e = err instanceof HelpSupportApiError ? err : undefined;
      toast.error(tErrors(resolveHelpSupportErrorKey(e?.statusCode, e?.errorCode)), {
        id: 'manager-support-ticket-submit-error',
      });
    },
  });

  return useCallback(
    async (data: ManagerSettingsHelpSupportTicketDraft, attachment?: File | null) => {
      if (mutation.isPending) return;
      try {
        await mutation.mutateAsync({ data, attachment });
      } catch {
        // Error surfaced via onError toast
      }
    },
    [mutation],
  );
}
