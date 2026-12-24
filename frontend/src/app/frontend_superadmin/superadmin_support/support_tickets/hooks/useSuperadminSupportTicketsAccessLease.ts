'use client';

// DATA FLOW: Real PostgreSQL support_access_grants lease grant & revoke -> useSuperadminSupportTicketsDetailActions.
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
  grantSupportTicketAccessLease,
  revokeSupportTicketAccessLease,
} from '@/app/frontend_superadmin/superadmin_support/support_tickets/api/superadmin_support_tickets_overview.api';
import { useSuperadminSupportTicketAgents } from '@/app/frontend_superadmin/superadmin_support/support_tickets/hooks/useSuperadminSupportTicketLookups';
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
  tkt, assignee, priority, messages, internalNotes, attachments, escalation, resolution, setTimeLimitedAccess, onSave,
}: UseSupportTicketAccessLeaseParams) {
  const [showGrantAccessModal, setShowGrantAccessModal] = useState(false);
  const [accessDuration, setAccessDuration] = useState<number>(30);
  const [accessScope, setAccessScope] = useState<'Read-Only Diagnostics' | 'Full Troubleshooting Mutation'>('Read-Only Diagnostics');
  const [accessJustification, setAccessJustification] = useState('');
  const [granteeUserId, setGranteeUserId] = useState('');
  const [isLeaseSubmitting, setIsLeaseSubmitting] = useState(false);
  const idempotencyRef = useRef<string | null>(null);
  const { agents } = useSuperadminSupportTicketAgents(assignee);

  useEffect(() => {
    if (!showGrantAccessModal || granteeUserId || agents.length === 0) return;
    const assigned = agents.find((a) => a.displayName === assignee);
    setGranteeUserId((assigned ?? agents[0]).id);
  }, [showGrantAccessModal, granteeUserId, agents, assignee]);

  const handleGrantAccessSubmit = async () => {
    if (accessJustification.trim().length < 5) {
      toast.error('Please enter at least 5 characters of justification', { id: 'superadmin:support_tickets:grant-access-reason-required' });
      return;
    }
    if (!granteeUserId) {
      toast.error('Select a target support agent (must differ from grantor for dual-control)', { id: 'superadmin:support_tickets:grant-access-agent-required' });
      return;
    }
    if (!idempotencyRef.current) idempotencyRef.current = crypto.randomUUID();
    setIsLeaseSubmitting(true);
    try {
      const lease = await grantSupportTicketAccessLease(
        tkt.id,
        { granteeUserId, durationMinutes: accessDuration, scope: accessScope, justification: accessJustification.trim() },
        idempotencyRef.current,
      );
      idempotencyRef.current = null;
      const nextAccess: SuperadminSupportTimeLimitedAccess = {
        hasActiveAccess: lease.hasActiveAccess, grantId: lease.grantId, granteeUserId: lease.granteeUserId,
        scopeKey: lease.scopeKey, persistedInDb: true, grantedTo: lease.grantedTo, grantedBy: lease.grantedBy,
        scope: lease.scope, justification: lease.justification, grantedAt: lease.grantedAt,
        expiresAt: lease.expiresAt, durationMinutes: lease.durationMinutes, auditId: lease.auditId,
      };
      setTimeLimitedAccess(nextAccess);
      onSave({ ...tkt, status: tkt.status, priority, assignee, messages, internalNotes, attachmentsList: attachments, escalation, resolution, timeLimitedAccess: nextAccess });
      setShowGrantAccessModal(false);
      setAccessJustification('');
      toast.success(`DB lease persisted for ${accessDuration}m (Audit #${lease.auditId.slice(0, 8)})`, { id: 'superadmin:support_tickets:access-granted' });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to persist support access lease', { id: 'superadmin:support_tickets:access-grant-failed' });
    } finally {
      setIsLeaseSubmitting(false);
    }
  };

  const handleRevokeAccess = async () => {
    setIsLeaseSubmitting(true);
    try {
      await revokeSupportTicketAccessLease(tkt.id);
      const nextAccess: SuperadminSupportTimeLimitedAccess = { hasActiveAccess: false, persistedInDb: true };
      setTimeLimitedAccess(nextAccess);
      onSave({ ...tkt, status: tkt.status, priority, assignee, messages, internalNotes, attachmentsList: attachments, escalation, resolution, timeLimitedAccess: nextAccess });
      toast.warning('Time-limited support access lease revoked in PostgreSQL.', { id: 'superadmin:support_tickets:access-revoked' });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to revoke support access lease', { id: 'superadmin:support_tickets:access-revoke-failed' });
    } finally {
      setIsLeaseSubmitting(false);
    }
  };

  return {
    showGrantAccessModal, setShowGrantAccessModal, accessDuration, setAccessDuration,
    accessScope, setAccessScope, accessJustification, setAccessJustification,
    granteeUserId, setGranteeUserId, leaseAgents: agents, isLeaseSubmitting,
    handleGrantAccessSubmit, handleRevokeAccess,
  };
}
