'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { SUPERADMIN_SUPPORT_ESCALATION_TIERS } from '@/app/frontend_superadmin/superadmin_support/support_tickets/constants/SuperadminSupportTicketsOverviewConstants';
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

  const [showResolveModal, setShowResolveModal] = useState(false);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [rootCause, setRootCause] = useState('');

  const [showReopenModal, setShowReopenModal] = useState(false);
  const [reopenReason, setReopenReason] = useState('');

  const [showGrantAccessModal, setShowGrantAccessModal] = useState(false);
  const [accessDuration, setAccessDuration] = useState<number>(30);
  const [accessScope, setAccessScope] = useState<'Read-Only Diagnostics' | 'Full Troubleshooting Mutation'>('Read-Only Diagnostics');
  const [accessJustification, setAccessJustification] = useState('');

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
      ...tkt,
      status: 'Resolved',
      priority,
      assignee,
      messages: nextMessages,
      replies: nextMessages.length,
      internalNotes,
      attachmentsList: attachments,
      escalation,
      resolution: res,
      timeLimitedAccess,
    });
    setShowResolveModal(false);
    toast.success('Ticket marked as Resolved', {
      id: 'superadmin:support_tickets:resolved',
    });
  };

  const handleReopenSubmit = () => {
    if (!reopenReason.trim()) {
      toast.error('Please state the reopen reason', {
        id: 'superadmin:support_tickets:reopen-reason-required',
      });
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
      ...tkt,
      status: 'Reopened',
      priority,
      assignee,
      messages: nextMessages,
      replies: nextMessages.length,
      internalNotes,
      attachmentsList: attachments,
      escalation,
      resolution,
      reopenReason: reopenReason.trim(),
      reopenedAt: new Date().toISOString(),
      timeLimitedAccess,
    });
    setShowReopenModal(false);
    toast.info(`Ticket reopened: ${reopenReason.trim()}`, {
      id: 'superadmin:support_tickets:reopened',
    });
  };

  const handleGrantAccessSubmit = () => {
    if (!accessJustification.trim()) {
      toast.error('A clear justification is required to grant time-limited access', {
        id: 'superadmin:support_tickets:grant-access-reason-required',
      });
      return;
    }
    const auditToken = `AUD-SEC-${typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function' ? crypto.randomUUID().slice(0, 8).toUpperCase() : String(Date.now())}`;
    const nextAccess: SuperadminSupportTimeLimitedAccess = {
      hasActiveAccess: true,
      grantedTo: assignee !== 'Unassigned' ? assignee : 'Designated Support Specialist',
      grantedBy: 'SuperAdmin Security Policy Officer',
      scope: accessScope,
      justification: accessJustification.trim(),
      grantedAt: new Date().toISOString(),
      expiresAt: `${accessDuration}m remaining`,
      durationMinutes: accessDuration,
      auditId: auditToken,
    };
    setTimeLimitedAccess(nextAccess);
    onSave({
      ...tkt,
      status: tkt.status,
      priority,
      assignee,
      messages,
      internalNotes,
      attachmentsList: attachments,
      escalation,
      resolution,
      timeLimitedAccess: nextAccess,
    });
    setShowGrantAccessModal(false);
    setAccessJustification('');
    toast.success(`Authorized: Time-limited support access granted for ${accessDuration}m (Audit #${auditToken})`, {
      id: 'superadmin:support_tickets:access-granted',
    });
  };

  const handleRevokeAccess = () => {
    const nextAccess: SuperadminSupportTimeLimitedAccess = { hasActiveAccess: false };
    setTimeLimitedAccess(nextAccess);
    onSave({
      ...tkt,
      status: tkt.status,
      priority,
      assignee,
      messages,
      internalNotes,
      attachmentsList: attachments,
      escalation,
      resolution,
      timeLimitedAccess: nextAccess,
    });
    toast.warning('Time-limited support access revoked. Member records re-shielded.', {
      id: 'superadmin:support_tickets:access-revoked',
    });
  };

  return {
    showEscalateModal, setShowEscalateModal, escalateTier, setEscalateTier, escalateReason, setEscalateReason, handleEscalateSubmit,
    showResolveModal, setShowResolveModal, resolutionNotes, setResolutionNotes, rootCause, setRootCause, handleResolveSubmit,
    showReopenModal, setShowReopenModal, reopenReason, setReopenReason, handleReopenSubmit,
    showGrantAccessModal, setShowGrantAccessModal, accessDuration, setAccessDuration, accessScope, setAccessScope, accessJustification, setAccessJustification, handleGrantAccessSubmit, handleRevokeAccess,
  };
}
