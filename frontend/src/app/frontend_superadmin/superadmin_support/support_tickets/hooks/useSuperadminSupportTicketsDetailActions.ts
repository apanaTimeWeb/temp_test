'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { SUPERADMIN_SUPPORT_ESCALATION_TIERS } from '@/app/frontend_superadmin/superadmin_support/support_tickets/constants/SuperadminSupportTicketsOverviewConstants';
import { useSuperadminSupportTicketsAccessLease } from '@/app/frontend_superadmin/superadmin_support/support_tickets/hooks/useSuperadminSupportTicketsAccessLease';
import { useSuperadminSupportTicketsResolution } from '@/app/frontend_superadmin/superadmin_support/support_tickets/hooks/useSuperadminSupportTicketsResolution';
import type {
  SuperadminSupportTicket,
  SuperadminSupportTicketEscalation,
  SuperadminSupportTicketMessage,
  SuperadminSupportTicketPriority,
  SuperadminSupportTicketResolution,
  SuperadminSupportTicketStatus,
  SuperadminSupportTimeLimitedAccess,
} from '@/app/frontend_superadmin/superadmin_support/support_tickets/types/SuperadminSupportTicketsOverviewTypes';

interface UseSupportTicketActionsParams {
  tkt: SuperadminSupportTicket;
  assignee: string;
  priority: SuperadminSupportTicketPriority;
  messages: SuperadminSupportTicketMessage[];
  internalNotes: Array<{ id: string; author: string; timestamp: string; note: string }>;
  attachments: import('@/app/frontend_superadmin/superadmin_support/support_tickets/types/SuperadminSupportTicketsOverviewTypes').SuperadminSupportTicketAttachment[];
  escalation: SuperadminSupportTicketEscalation;
  resolution: SuperadminSupportTicketResolution;
  timeLimitedAccess: SuperadminSupportTimeLimitedAccess;
  setStatus: React.Dispatch<React.SetStateAction<SuperadminSupportTicketStatus>>;
  setPriority: React.Dispatch<React.SetStateAction<SuperadminSupportTicketPriority>>;
  setMessages: React.Dispatch<React.SetStateAction<SuperadminSupportTicketMessage[]>>;
  setEscalation: React.Dispatch<React.SetStateAction<SuperadminSupportTicketEscalation>>;
  setResolution: React.Dispatch<React.SetStateAction<SuperadminSupportTicketResolution>>;
  setTimeLimitedAccess: React.Dispatch<React.SetStateAction<SuperadminSupportTimeLimitedAccess>>;
  onSave: (updated: SuperadminSupportTicket) => void;
}

export function useSuperadminSupportTicketsDetailActions({
  tkt,
  assignee,
  priority,
  messages,
  internalNotes,
  attachments,
  escalation,
  resolution,
  timeLimitedAccess,
  setStatus,
  setPriority,
  setMessages,
  setEscalation,
  setResolution,
  setTimeLimitedAccess,
  onSave,
}: UseSupportTicketActionsParams) {
  const [showEscalateModal, setShowEscalateModal] = useState(false);
  const [escalateTier, setEscalateTier] = useState<(typeof SUPERADMIN_SUPPORT_ESCALATION_TIERS)[number]>('Tier-2 Technical Specialist');
  const [escalateReason, setEscalateReason] = useState('');

  const accessLease = useSuperadminSupportTicketsAccessLease({
    tkt, assignee, priority, messages, internalNotes, attachments, escalation, resolution, setTimeLimitedAccess, onSave,
  });
  const resolutionActions = useSuperadminSupportTicketsResolution({
    tkt, assignee, priority, messages, internalNotes, attachments, escalation, resolution,
    timeLimitedAccess, setStatus, setMessages, setResolution, onSave,
  });

  const handleEscalateSubmit = () => {
    if (!escalateReason.trim()) {
      toast.error('Please specify an escalation justification', { id: 'superadmin:support_tickets:escalate-reason-required' });
      return;
    }
    const nextEscalation: SuperadminSupportTicketEscalation = {
      isEscalated: true,
      escalatedTo: escalateTier,
      escalatedAt: new Date().toISOString(),
      escalatedBy: 'SuperAdmin Duty Officer',
      reason: escalateReason.trim(),
    };
    const nextMessages: SuperadminSupportTicketMessage[] = [
      ...messages,
      {
        id: `msg-esc-${Date.now()}`,
        sender: 'Escalation Dispatcher',
        role: 'system',
        timestamp: new Date().toISOString(),
        text: `Ticket escalated to ${escalateTier}. Justification: ${escalateReason.trim()}`,
      },
    ];
    setEscalation(nextEscalation);
    setStatus('Escalated');
    setPriority('High');
    setMessages(nextMessages);
    onSave({
      ...tkt,
      status: 'Escalated',
      priority: 'High',
      assignee,
      messages: nextMessages,
      replies: nextMessages.length,
      internalNotes,
      attachmentsList: attachments,
      escalation: nextEscalation,
      resolution,
      timeLimitedAccess,
    });
    setShowEscalateModal(false);
    setEscalateReason('');
    toast.success(`Ticket escalated to ${escalateTier}`, { id: 'superadmin:support_tickets:escalated' });
  };

  return {
    showEscalateModal, setShowEscalateModal, escalateTier, setEscalateTier, escalateReason, setEscalateReason, handleEscalateSubmit,
    ...resolutionActions,
    ...accessLease,
  };
}
