'use client';

import { useSuperadminSupportTicketsOverviewConfirm } from '@/app/frontend_superadmin/superadmin_support/support_tickets/hooks/useSuperadminSupportTicketsOverviewConfirm';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import type {
  SuperadminSupportTicketsDetailPanelProps,
  SuperadminSupportTicketMessage,
  SuperadminSupportTicketAttachment,
  SuperadminSupportTicketStatus,
  SuperadminSupportTicketPriority,
  SuperadminSupportTicketEscalation,
  SuperadminSupportTicketResolution,
  SuperadminSupportTimeLimitedAccess,
} from '@/app/frontend_superadmin/superadmin_support/support_tickets/types/SuperadminSupportTicketsOverviewTypes';
import { useTranslations } from 'next-intl';
import SuperadminSupportTicketsDetailHeader from '@/app/frontend_superadmin/superadmin_support/support_tickets/components/SuperadminSupportTicketsDetailHeader';
import SuperadminSupportTicketsDetailModals from '@/app/frontend_superadmin/superadmin_support/support_tickets/components/SuperadminSupportTicketsDetailModals';
import SuperadminSupportTicketsDetailTabs from '@/app/frontend_superadmin/superadmin_support/support_tickets/components/SuperadminSupportTicketsDetailTabs';
import SuperadminSupportTicketsConversationThread from '@/app/frontend_superadmin/superadmin_support/support_tickets/components/SuperadminSupportTicketsConversationThread';
import SuperadminSupportTicketsDetailNavTabs from '@/app/frontend_superadmin/superadmin_support/support_tickets/components/SuperadminSupportTicketsDetailNavTabs';
import { useSuperadminSupportTicketsDetailActions } from '@/app/frontend_superadmin/superadmin_support/support_tickets/hooks/useSuperadminSupportTicketsDetailActions';
import { useSuperadminSupportTicketsDialogFocus } from '@/app/frontend_superadmin/superadmin_support/support_tickets/hooks/useSuperadminSupportTicketsDialogFocus';
import { useSuperadminSupportTicketsReplyControls } from '@/app/frontend_superadmin/superadmin_support/support_tickets/hooks/useSuperadminSupportTicketsReplyControls';

export default function SuperadminSupportTicketsOverviewDetailPanel({
  tkt,
  onClose,
  onSave,
}: SuperadminSupportTicketsDetailPanelProps) {
  const confirm = useSuperadminSupportTicketsOverviewConfirm();
  const t = useTranslations('SUPERADMIN_SUPPORT_TICKETS');

  const [status, setStatus] = useState<SuperadminSupportTicketStatus>(tkt.status);
  const [priority, setPriority] = useState<SuperadminSupportTicketPriority>(tkt.priority);
  const [assignee, setAssignee] = useState(tkt.assignee);
  const [activeTab, setActiveTab] = useState<'conversation' | 'internal_notes' | 'attachments' | 'sla_escalation'>('conversation');
  const [mounted, setMounted] = useState(false);
  const [operationMessage, setOperationMessage] = useState('');

  const [messages, setMessages] = useState<SuperadminSupportTicketMessage[]>(() => {
    if (tkt.messages && tkt.messages.length > 0) return tkt.messages;
    if (!tkt.desc) return [];
    return [{ id: `msg-${tkt.id}-inbound`, sender: tkt.contact || tkt.tenant, role: 'tenant_admin', timestamp: tkt.age, text: tkt.desc }];
  });
  const [internalNotes, setInternalNotes] = useState(() => tkt.internalNotes ?? []);
  const [attachments, setAttachments] = useState<SuperadminSupportTicketAttachment[]>(() => tkt.attachmentsList ?? []);
  const [escalation, setEscalation] = useState<SuperadminSupportTicketEscalation>(() => tkt.escalation || { isEscalated: tkt.status === 'Escalated' });
  const [resolution, setResolution] = useState<SuperadminSupportTicketResolution>(() => tkt.resolution || {});
  const [timeLimitedAccess, setTimeLimitedAccess] = useState<SuperadminSupportTimeLimitedAccess>(() => tkt.timeLimitedAccess || { hasActiveAccess: false });

  const replyControls = useSuperadminSupportTicketsReplyControls({
    tkt, status, assignee, priority, activeTab, escalation, resolution, timeLimitedAccess,
    messages, setMessages, internalNotes, setInternalNotes, attachments, setAttachments, setOperationMessage, onSave,
  });

  const actions = useSuperadminSupportTicketsDetailActions({
    tkt, assignee, priority, messages, internalNotes, attachments, escalation, resolution, timeLimitedAccess,
    setStatus, setPriority, setMessages, setEscalation, setResolution, setTimeLimitedAccess, onSave,
  });

  const isDirty = status !== tkt.status || assignee !== tkt.assignee || priority !== tkt.priority || replyControls.replyText.trim().length > 0;
  const { dialogRef, requestClose } = useSuperadminSupportTicketsDialogFocus({
    isDirty,
    unsavedWarning: t('COPY.UNSAVED_CHANGES_WARNING'),
    confirm,
    onClose,
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  const panelContent = (
    <div
      className="fixed inset-0 z-30 bg-overlay-backdrop backdrop-blur-md flex justify-center items-center p-2 sm:p-4 md:p-6 overflow-y-auto motion-safe:animate-in motion-safe:fade-in motion-reduce:animate-none"
      onClick={requestClose}
      data-testid="superadmin-superadmin-support-tickets-overview-detail-panel-div-line-72"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="superadmin-support-ticket-detail-title"
        className="sa-detail-panel-dvh bg-card border border-border rounded-2xl shadow-sm w-full max-w-5xl flex flex-col my-auto overflow-hidden text-text-primary motion-safe:animate-in zoom-in-95 motion-safe:duration-200 ease-out"
        onClick={(e) => e.stopPropagation()}
        data-testid="superadmin-superadmin-support-tickets-overview-detail-panel-div-line-73"
      >
        <SuperadminSupportTicketsDetailHeader
          tkt={tkt}
          status={status}
          setStatus={setStatus}
          priority={priority}
          setPriority={setPriority}
          assignee={assignee}
          setAssignee={setAssignee}
          timeLimitedAccess={timeLimitedAccess}
          onOpenEscalate={() => actions.setShowEscalateModal(true)}
          onOpenResolve={() => actions.setShowResolveModal(true)}
          onOpenReopen={() => actions.setShowReopenModal(true)}
          onOpenGrantAccess={() => actions.setShowGrantAccessModal(true)}
          onRevokeAccess={actions.handleRevokeAccess}
          onClose={requestClose}
          onSavePreview={() => {
            onSave({ ...tkt, status, assignee, priority, messages, internalNotes, attachmentsList: attachments, escalation, resolution, timeLimitedAccess });
            setOperationMessage('Ticket updates saved.');
          }}
          t={t}
        />

        <SuperadminSupportTicketsDetailNavTabs
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          messagesCount={messages.length}
          internalNotesCount={internalNotes.length}
          attachmentsCount={attachments.length}
          t={t}
        />

        {activeTab === 'conversation' ? (
          <SuperadminSupportTicketsConversationThread
            messages={messages}
            messagesEndRef={replyControls.messagesEndRef}
            isInternalNote={replyControls.isInternalNote}
            setIsInternalNote={replyControls.setIsInternalNote}
            replyText={replyControls.replyText}
            setReplyText={replyControls.setReplyText}
            operationMessage={operationMessage}
            setOperationMessage={setOperationMessage}
            handleSendReply={replyControls.handleSendReply}
            onOpenAttachments={() => setActiveTab('attachments')}
            t={t}
          />
        ) : (
          <SuperadminSupportTicketsDetailTabs
            activeTab={activeTab}
            internalNotes={internalNotes}
            attachments={attachments}
            newAttachmentName={replyControls.newAttachmentName}
            setNewAttachmentName={replyControls.setNewAttachmentName}
            onAddAttachment={replyControls.handleAddAttachment}
            tkt={tkt}
            priority={priority}
            escalation={escalation}
            resolution={resolution}
            t={t}
          />
        )}
      </div>

      <SuperadminSupportTicketsDetailModals
        showEscalateModal={actions.showEscalateModal} setShowEscalateModal={actions.setShowEscalateModal}
        escalateTier={actions.escalateTier} setEscalateTier={actions.setEscalateTier}
        escalateReason={actions.escalateReason} setEscalateReason={actions.setEscalateReason}
        onEscalateSubmit={actions.handleEscalateSubmit}
        showResolveModal={actions.showResolveModal} setShowResolveModal={actions.setShowResolveModal}
        resolutionNotes={actions.resolutionNotes} setResolutionNotes={actions.setResolutionNotes}
        rootCause={actions.rootCause} setRootCause={actions.setRootCause}
        onResolveSubmit={actions.handleResolveSubmit}
        showReopenModal={actions.showReopenModal} setShowReopenModal={actions.setShowReopenModal}
        reopenReason={actions.reopenReason} setReopenReason={actions.setReopenReason}
        onReopenSubmit={actions.handleReopenSubmit}
        showGrantAccessModal={actions.showGrantAccessModal} setShowGrantAccessModal={actions.setShowGrantAccessModal}
        accessDuration={actions.accessDuration} setAccessDuration={actions.setAccessDuration}
        accessScope={actions.accessScope} setAccessScope={actions.setAccessScope}
        accessJustification={actions.accessJustification} setAccessJustification={actions.setAccessJustification}
        granteeUserId={actions.granteeUserId} setGranteeUserId={actions.setGranteeUserId}
        leaseAgents={actions.leaseAgents} isLeaseSubmitting={actions.isLeaseSubmitting}
        onGrantAccessSubmit={actions.handleGrantAccessSubmit}
        t={t}
      />
    </div>
  );

  if (!mounted || typeof document === 'undefined') return null;
  return createPortal(panelContent, document.body);
}
