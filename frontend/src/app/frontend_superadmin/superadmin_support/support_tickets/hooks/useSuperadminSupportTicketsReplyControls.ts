'use client';

// DATA FLOW: Support ticket reply, internal note, and attachment state handlers -> DetailPanel.
import { useState, useEffect, useRef } from 'react';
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

interface UseSupportReplyControlsParams {
  tkt: SuperadminSupportTicket;
  status: SuperadminSupportTicketStatus;
  assignee: string;
  priority: SuperadminSupportTicketPriority;
  activeTab: string;
  escalation: SuperadminSupportTicketEscalation;
  resolution: SuperadminSupportTicketResolution;
  timeLimitedAccess: SuperadminSupportTimeLimitedAccess;
  messages: SuperadminSupportTicketMessage[];
  setMessages: React.Dispatch<React.SetStateAction<SuperadminSupportTicketMessage[]>>;
  internalNotes: Array<{ id: string; author: string; timestamp: string; note: string }>;
  setInternalNotes: React.Dispatch<React.SetStateAction<Array<{ id: string; author: string; timestamp: string; note: string }>>>;
  attachments: SuperadminSupportTicketAttachment[];
  setAttachments: React.Dispatch<React.SetStateAction<SuperadminSupportTicketAttachment[]>>;
  setOperationMessage: (msg: string) => void;
  onSave: (updated: SuperadminSupportTicket) => void;
}

export function useSuperadminSupportTicketsReplyControls({
  tkt, status, assignee, priority, activeTab, escalation, resolution, timeLimitedAccess,
  messages, setMessages, internalNotes, setInternalNotes, attachments, setAttachments, setOperationMessage, onSave,
}: UseSupportReplyControlsParams) {
  const [replyText, setReplyText] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);
  const [newAttachmentName, setNewAttachmentName] = useState('');
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (activeTab === 'conversation' && messagesEndRef.current && typeof messagesEndRef.current.scrollIntoView === 'function') {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, activeTab]);

  const handleSendReply = () => {
    if (!replyText.trim()) return;
    const staffLabel = assignee !== 'Unassigned' ? assignee : isInternalNote ? 'SuperAdmin Staff' : 'Support Staff';
    if (isInternalNote) {
      const nextNotes = [{ id: `note-${Date.now()}`, author: staffLabel, timestamp: new Date().toISOString(), note: replyText.trim() }, ...internalNotes];
      setInternalNotes(nextNotes);
      setReplyText('');
      setOperationMessage('');
      onSave({ ...tkt, status, assignee, priority, messages, internalNotes: nextNotes, attachmentsList: attachments, escalation, resolution, timeLimitedAccess });
      toast.success('Internal confidential note added to ticket history', { id: 'superadmin:support_tickets:internal-note-added' });
      return;
    }
    const nextMessages: SuperadminSupportTicketMessage[] = [...messages, { id: `msg-${Date.now()}`, sender: staffLabel, role: 'support_agent', timestamp: new Date().toISOString(), text: replyText.trim() }];
    setMessages(nextMessages);
    setReplyText('');
    setOperationMessage('');
    onSave({ ...tkt, status, assignee, priority, messages: nextMessages, replies: nextMessages.length, internalNotes, attachmentsList: attachments, escalation, resolution, timeLimitedAccess });
    toast.success(`Public reply dispatched to ${tkt.tenant}`, { id: 'superadmin:support_tickets:public-reply-sent' });
  };

  const handleAddAttachment = () => {
    if (!newAttachmentName.trim()) {
      toast.error('Please enter attachment file name', { id: 'superadmin:support_tickets:attachment-name-required' });
      return;
    }
    const attachedName = newAttachmentName.trim();
    const nextAttachments: SuperadminSupportTicketAttachment[] = [
      ...attachments,
      { name: attachedName, size: '380 KB', type: attachedName.endsWith('.pdf') ? 'application/pdf' : 'image/png', uploadedAt: new Date().toISOString() },
    ];
    setAttachments(nextAttachments);
    setNewAttachmentName('');
    onSave({ ...tkt, status, assignee, priority, messages, internalNotes, attachmentsList: nextAttachments, hasAttachment: nextAttachments.length > 0, escalation, resolution, timeLimitedAccess });
    toast.success(`Attached ${attachedName} to ticket`, { id: 'superadmin:support_tickets:attachment-added' });
  };

  return {
    replyText, setReplyText, isInternalNote, setIsInternalNote,
    newAttachmentName, setNewAttachmentName, messagesEndRef,
    handleSendReply, handleAddAttachment,
  };
}
