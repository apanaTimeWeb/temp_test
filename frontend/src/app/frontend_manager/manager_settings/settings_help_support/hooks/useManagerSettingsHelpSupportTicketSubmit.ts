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
import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';
import { createIdempotencyKey } from '@/lib/api';
import { logger } from '@/lib/logger';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useRef } from 'react';
import { toast } from '@/lib/toast';

export interface TicketSubmitResult {
  readonly ok: boolean;
  readonly ticketId?: string;
  readonly ticketCode?: string;
  readonly attachmentFailed?: boolean;
}

/** DATA FLOW: TicketForm -> useManagerSettingsHelpSupportTicketSubmit (TanStack Query v5) -> create/attach APIs. */
export function useManagerSettingsHelpSupportTicketSubmit(
  onSuccess: () => void,
  branchId?: string,
) {
  const tErrors = useTranslations('manager.manager_help_support.errors');
  const tUi = useTranslations('manager.manager_help_support.ui');
  const queryClient = useQueryClient();
  const submitKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const attachKeyRef = useRef<{ fp: string; key: string } | null>(null);

  const mutation = useMutation({
    mutationFn: async ({
      data,
      attachment,
      existingTicketId,
      existingTicketCode,
    }: {
      data: ManagerSettingsHelpSupportTicketDraft;
      attachment?: File | null;
      existingTicketId?: string;
      existingTicketCode?: string;
    }): Promise<TicketSubmitResult> => {
      let createdId = existingTicketId ?? '';
      let ticketCode = existingTicketCode ?? '';

      if (!createdId) {
        // Never send libraryId as branchId (causes guaranteed 404).
        const body = {
          ...(branchId ? { branchId } : {}),
          category: data.category,
          subject: data.subject,
          description: data.description,
          priority: data.priority,
        };
        const res = await createManagerHelpSupportTicket(
          body,
          nextHelpSupportIdempotencyKey(submitKeyRef, JSON.stringify(body), createIdempotencyKey),
        );
        if (!res.success) {
          logger.warn('Support ticket submission failed', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
          throw new HelpSupportApiError(resolveSafeApiErrorMessage(res.message, res.statusCode, ''), res.statusCode, res.errorCode);
        }
        createdId = res.data && typeof res.data === 'object' && 'id' in res.data ? String(res.data.id ?? '') : '';
        ticketCode =
          res.data && typeof res.data === 'object'
            ? String(('ticketCode' in res.data ? res.data.ticketCode : undefined) || ('ticketNumber' in res.data ? res.data.ticketNumber : undefined) || createdId)
            : createdId;
      }

      if (attachment && createdId) {
        const uploadRes = await uploadManagerHelpSupportAttachment(
          createdId,
          attachment,
          nextHelpSupportIdempotencyKey(attachKeyRef, `${createdId}:${attachment.name}:${attachment.size}`, createIdempotencyKey),
        );
        if (!uploadRes.success) {
          logger.warn('Support ticket attachment upload failed', { errorCode: uploadRes.errorCode, statusCode: uploadRes.statusCode, requestId: uploadRes.requestId });
          return { ok: false, ticketId: createdId, ticketCode, attachmentFailed: true };
        }
        attachKeyRef.current = null;
      }
      return { ok: true, ticketId: createdId, ticketCode, attachmentFailed: false };
    },
    onSuccess: (result, variables) => {
      submitKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: MANAGER_SETTINGS_HELP_SUPPORT_QUERY_KEYS.all });
      const labelCode = result.ticketCode || '—';
      if (result.attachmentFailed) {
        toast.warning(tUi('ticket_saved_attachment_failed', { subject: variables.data.subject, code: labelCode }), {
          id: 'manager-support-ticket-submit',
        });
        return;
      }
      toast.success(
        variables.attachment
          ? tUi('ticket_submitted_with_attachment', { subject: variables.data.subject, code: labelCode })
          : tUi('ticket_submitted_success', { subject: variables.data.subject, code: labelCode }),
        { id: 'manager-support-ticket-submit' },
      );
      onSuccess();
    },
    onError: (err) => {
      const e = err instanceof HelpSupportApiError ? err : undefined;
      toast.error(resolveSafeApiErrorMessage(e?.message, e?.statusCode, tErrors(resolveHelpSupportErrorKey(e?.statusCode, e?.errorCode))), { id: 'manager-support-ticket-submit-error' });
    },
  });

  return useCallback(
    async (
      data: ManagerSettingsHelpSupportTicketDraft,
      attachment?: File | null,
      existing?: { ticketId: string; ticketCode: string },
    ): Promise<TicketSubmitResult> => {
      if (mutation.isPending) return { ok: false };
      try {
        return await mutation.mutateAsync({
          data,
          attachment,
          existingTicketId: existing?.ticketId,
          existingTicketCode: existing?.ticketCode,
        });
      } catch {
        return { ok: false };
      }
    },
    [mutation],
  );
}
