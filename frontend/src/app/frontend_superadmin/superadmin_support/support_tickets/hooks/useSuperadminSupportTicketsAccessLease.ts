'use client';

// DATA FLOW: Time-limited support access lease grant & revoke controls -> useSuperadminSupportTicketsDetailActions.
import { useState } from 'react';
import { toast } from 'sonner';
import type {
  SuperadminSupportTicket,
  SuperadminSupportTicketAttachment,
  SuperadminSupportTicketEscalation,
  SuperadminSupportTicketMessage,
  SuperadminSupportTicketPriority,
  SuperadminSupportTicketResolution,
  SuperadminSupportTimeLimitedAccess,
} from '@/app/frontend_superadmin/superadmin_support/support_tickets/types/SuperadminSupportTicketsOverviewTypes';

interface UseSupportTicketAccessLeaseParams {
  tkt: SuperadminSupportTicket;
  assignee: string;
  priority: SuperadminSupportTicketPriority;
  messages: SuperadminSupportTicketMessage[];
  internalNotes: Array<{ id: string; author: string; timestamp: string; note: string }>;
  attachments: SuperadminSupportTicketAttachment[];
  escalation: SuperadminSupportTicketEscalation;
  resolution: SuperadminSupportTicketResolution;
  setTimeLimitedAccess: React.Dispatch<React.SetStateAction<SuperadminSupportTimeLimitedAccess>>;
  onSave: (updated: SuperadminSupportTicket) => void;
}

export function useSuperadminSupportTicketsAccessLease({
  tkt,
  assignee,
  priority,
  messages,
  internalNotes,
  attachments,
  escalation,
  resolution,
  setTimeLimitedAccess,
  onSave,
}: UseSupportTicketAccessLeaseParams) {
  const [showGrantAccessModal, setShowGrantAccessModal] = useState(false);
  const [accessDuration, setAccessDuration] = useState<number>(30);
  const [accessScope, setAccessScope] = useState<'Read-Only Diagnostics' | 'Full Troubleshooting Mutation'>('Read-Only Diagnostics');
  const [accessJustification, setAccessJustification] = useState('');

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
    showGrantAccessModal,
    setShowGrantAccessModal,
    accessDuration,
    setAccessDuration,
    accessScope,
    setAccessScope,
    accessJustification,
    setAccessJustification,
    handleGrantAccessSubmit,
    handleRevokeAccess,
  };
}
