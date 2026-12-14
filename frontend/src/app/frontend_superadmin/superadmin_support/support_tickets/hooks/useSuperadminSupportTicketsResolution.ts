'use client';

// DATA FLOW: Support ticket Resolve & Reopen modal state & handlers -> useSuperadminSupportTicketsDetailActions.
import { useState } from 'react';
import { toast } from 'sonner';
import type {
  SuperadminSupportTicket,
  SuperadminSupportTicketAttachment,
  SuperadminSupportTicketEscalation,
  SuperadminSupportTicketMessage,
  SuperadminSupportTicketPriority,
  SuperadminSupportTicketResolution,
  SuperadminSupportTicketStatus,
  SuperadminSupportTimeLimitedAccess,
} from '@/app/frontend_superadmin/superadmin_support/support_tickets/types/SuperadminSupportTicketsOverviewTypes';

interface UseSupportTicketResolutionParams {
  tkt: SuperadminSupportTicket;
  assignee: string;
  priority: SuperadminSupportTicketPriority;
  messages: SuperadminSupportTicketMessage[];
  internalNotes: Array<{ id: string; author: string; timestamp: string; note: string }>;
  attachments: SuperadminSupportTicketAttachment[];
  escalation: SuperadminSupportTicketEscalation;
  resolution: SuperadminSupportTicketResolution;
  timeLimitedAccess: SuperadminSupportTimeLimitedAccess;
  setStatus: React.Dispatch<React.SetStateAction<SuperadminSupportTicketStatus>>;
  setMessages: React.Dispatch<React.SetStateAction<SuperadminSupportTicketMessage[]>>;
  setResolution: React.Dispatch<React.SetStateAction<SuperadminSupportTicketResolution>>;
  onSave: (updated: SuperadminSupportTicket) => void;
}

export function useSuperadminSupportTicketsResolution({
  tkt, assignee, priority, messages, internalNotes, attachments, escalation, resolution,
  timeLimitedAccess, setStatus, setMessages, setResolution, onSave,
}: UseSupportTicketResolutionParams) {
  const [showResolveModal, setShowResolveModal] = useState(false);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [rootCause, setRootCause] = useState('');
  const [showReopenModal, setShowReopenModal] = useState(false);
  const [reopenReason, setReopenReason] = useState('');

  const handleResolveSubmit = () => {
    if (!resolutionNotes.trim()) {
      toast.error('Please enter resolution summary', { id: 'superadmin:support_tickets:resolve-notes-required' });
      return;
    }
    const res: SuperadminSupportTicketResolution = {
      resolvedAt: new Date().toISOString(),
      resolvedBy: assignee !== 'Unassigned' ? assignee : 'SuperAdmin Lead',
      notes: resolutionNotes.trim(),
      rootCause: rootCause.trim() || 'Software defect or configuration discrepancy resolved.',
    };
    const nextMessages: SuperadminSupportTicketMessage[] = [
      ...messages,
      {
        id: `msg-res-${Date.now()}`,
        sender: 'Resolution Bot',
        role: 'system',
        timestamp: new Date().toISOString(),
        text: `Ticket resolved by ${res.resolvedBy}. Summary: ${resolutionNotes.trim()}`,
      },
    ];
    setResolution(res);
    setStatus('Resolved');
    setMessages(nextMessages);
    onSave({
      ...tkt, status: 'Resolved', priority, assignee, messages: nextMessages, replies: nextMessages.length,
      internalNotes, attachmentsList: attachments, escalation, resolution: res, timeLimitedAccess,
    });
    setShowResolveModal(false);
    toast.success('Ticket marked as Resolved', { id: 'superadmin:support_tickets:resolved' });
  };

  const handleReopenSubmit = () => {
    if (!reopenReason.trim()) {
      toast.error('Please state the reopen reason', { id: 'superadmin:support_tickets:reopen-reason-required' });
      return;
    }
    const nextMessages: SuperadminSupportTicketMessage[] = [
      ...messages,
      {
        id: `msg-reopen-${Date.now()}`,
        sender: 'Reopen Notice',
        role: 'system',
        timestamp: new Date().toISOString(),
        text: `Ticket reopened. Reason: ${reopenReason.trim()}`,
      },
    ];
    setStatus('Reopened');
    setMessages(nextMessages);
    onSave({
      ...tkt, status: 'Reopened', priority, assignee, messages: nextMessages, replies: nextMessages.length,
      internalNotes, attachmentsList: attachments, escalation, resolution,
      reopenReason: reopenReason.trim(), reopenedAt: new Date().toISOString(), timeLimitedAccess,
    });
    setShowReopenModal(false);
    toast.info(`Ticket reopened: ${reopenReason.trim()}`, { id: 'superadmin:support_tickets:reopened' });
  };

  return {
    showResolveModal, setShowResolveModal, resolutionNotes, setResolutionNotes, rootCause, setRootCause, handleResolveSubmit,
    showReopenModal, setShowReopenModal, reopenReason, setReopenReason, handleReopenSubmit,
  };
}
