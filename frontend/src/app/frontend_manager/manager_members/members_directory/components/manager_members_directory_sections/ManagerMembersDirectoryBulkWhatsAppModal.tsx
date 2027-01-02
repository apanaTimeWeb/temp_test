'use client';

import { CheckCircle2,MessageSquare,Send,ShieldCheck,X } from 'lucide-react';
import { useEffect,useState } from 'react';
import { toast } from '@/lib/toast';
import type { ManagerMembersDirectoryRecord } from '@/app/frontend_manager/manager_members/members_directory/types/ManagerMembersDirectoryTypes';
import { maskManagerMemberPhone } from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryPrivacy';
import { normalizeDirectoryWhatsAppPhone } from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryMoneyAndPhone';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { recordManualWhatsappDispatch } from '@/lib/whatsapp-log';

interface ManagerMembersDirectoryBulkWhatsAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  members: ManagerMembersDirectoryRecord[];
  totalMatchingCount?: number;
  isPageScoped?: boolean;
  onComplete: () => void;
}

const DIRECTORY_TEMPLATES = [
  {
    label: 'General Notice',
    text: 'Hello {name}, this is an official announcement from our library. Please be informed that library hours will remain standard this week. Happy studying!',
  },
  {
    label: 'Membership Status',
    text: 'Hello {name}, your library membership ({id} • {type} plan) expires on {expiry}. Please ensure timely renewal to continue uninterrupted seat access.',
  },
  {
    label: 'Seat Allotment Update',
    text: 'Hello {name}, your assigned study seat {seat} in {shift} is verified. Please carry your Smart ID card during visits.',
  },
];

export function ManagerMembersDirectoryBulkWhatsAppModal({
  isOpen,
  onClose,
  members,
  totalMatchingCount,
  isPageScoped = false,
  onComplete,
}: ManagerMembersDirectoryBulkWhatsAppModalProps) {
  useModalScrollLock(isOpen);
  const [openedKeys, setOpenedKeys] = useState<Set<string>>(new Set());
  const [messageTemplate, setMessageTemplate] = useState(DIRECTORY_TEMPLATES[0].text);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || members.length === 0) return null;

  const personalize = (template: string, member: ManagerMembersDirectoryRecord) => {
    const displayId = member.smartId?.trim() || member.id;
    return template
      .replace(/{name}/gi, member.name)
      .replace(/{id}/gi, displayId)
      .replace(/{type}/gi, member.type)
      .replace(/{seat}/gi, member.seat || 'General Study')
      .replace(/{shift}/gi, member.shift || 'General Shift')
      .replace(/{expiry}/gi, member.expiryDate || 'N/A');
  };

  const handleSendSingle = (member: ManagerMembersDirectoryRecord) => {
    const targetPhone = normalizeDirectoryWhatsAppPhone(member.phone);
    if (!targetPhone) {
      toast.error(`Valid phone number missing for ${member.name}.`, { id: `manager-members-bulk-wa-invalid-${member.id}` });
      return;
    }
    const rawMessage = personalize(messageTemplate, member);
    const body = encodeURIComponent(rawMessage);

    const url = `https://wa.me/${targetPhone}?text=${body}`;
    const popup = window.open(url, '_blank', 'noopener,noreferrer');
    if (popup) {
      popup.opener = null;
    }
    recordManualWhatsappDispatch({
      recipientPhone: targetPhone,
      messageContent: rawMessage,
      messageType: 'notice',
      memberId: member.id,
    });

    setOpenedKeys((prev) => {
      const next = new Set(prev);
      next.add(member.id);
      return next;
    });

    toast.success(`WhatsApp message opened for ${member.name} (+${targetPhone})`, {
      id: `manager-members-bulk-wa-single-${member.id}`,
    });
  };

  const openedCount = openedKeys.size;
  const totalCount = members.length;
  const progressPct = Math.round((openedCount / totalCount) * 100);
  const isComplete = openedCount === totalCount;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-page/80 backdrop-blur-sm motion-safe:transition-opacity motion-safe:duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bulk-members-whatsapp-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl bg-overlay border border-border rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-surface">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-success text-on-success flex items-center justify-center shadow-sm">
              <MessageSquare size={20} aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 id="bulk-members-whatsapp-title" className="text-base font-bold text-text-primary">Bulk WhatsApp Dispatch Queue</h2>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-success text-on-success">
                  {isPageScoped && totalMatchingCount && totalMatchingCount > members.length
                    ? `${members.length} Loaded of ${totalMatchingCount} Matching`
                    : `${members.length} Members in Queue`}
                </span>
              </div>
              <p className="text-xs text-text-secondary mt-0.5">
                {isPageScoped && totalMatchingCount && totalMatchingCount > members.length
                  ? 'Scoped to loaded page rows. Increase Rows per page (up to 100) or select specific rows to expand queue.'
                  : 'Safe semi-automated click-to-chat queue (avoids popup blockers & spam flags)'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1">
          {/* Progress */}
          <div className="p-3.5 rounded-xl bg-surface border border-border flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider block">
                Queue Progress
              </span>
              <span className="text-sm font-bold text-text-primary">
                {openedCount} of {totalCount} Messages Opened ({progressPct}%)
              </span>
            </div>
            <progress
              value={openedCount}
              max={totalCount}
              aria-label={`WhatsApp queue progress: ${progressPct}%`}
              className="md-wa-progress"
            />
          </div>

          {/* Preset Template Buttons */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-semibold text-text-secondary">Preset Templates:</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {DIRECTORY_TEMPLATES.map((tmpl) => (
                <button
                  type="button"
                  key={tmpl.label}
                  onClick={() => setMessageTemplate(tmpl.text)}
                  className={`px-2.5 py-1 text-xs rounded-lg border motion-safe:transition-colors ${
                    messageTemplate === tmpl.text
                      ? 'bg-primary text-on-primary border-primary font-semibold'
                      : 'bg-surface border-border text-text-secondary hover:text-text-primary'
                  }`}
                >
                  {tmpl.label}
                </button>
              ))}
            </div>
          </div>

          {/* Template Textarea */}
          <div>
            <label htmlFor="members-msg-template" className="text-xs font-semibold text-text-secondary block mb-1">
              Message Template (supports <code className="text-primary-text">{'{name}'}</code>, <code className="text-primary-text">{'{id}'}</code>, <code className="text-primary-text">{'{expiry}'}</code>, <code className="text-primary-text">{'{seat}'}</code>):
            </label>
            <textarea name="members_msg_template" maxLength={1000}
              id="members-msg-template"
              rows={3}
              value={messageTemplate}
              onChange={(e) => setMessageTemplate(e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-lg border border-border bg-surface text-text-primary focus:outline-none focus:ring-1 focus:ring-focus-ring"
            />
          </div>

          {/* Queue List */}
          <div className="border border-border rounded-xl divide-y divide-border overflow-hidden bg-surface max-h-60 overflow-y-auto">
            {members.map((m) => {
              const isOpened = openedKeys.has(m.id);
              return (
                <div
                  key={m.id}
                  className="p-3 flex items-center justify-between gap-3 hover:bg-surface-hover motion-safe:transition-colors"
                >
                  <div>
                    <p className="text-sm font-bold text-text-primary leading-tight">
                      {m.name}
                    </p>
                    <p className="text-xs text-text-secondary mt-0.5">
                      <span className="font-mono">{m.smartId?.trim() || (m.id.length > 16 ? `${m.id.slice(0, 8)}…` : m.id)}</span> • {m.type} • {maskManagerMemberPhone(m.phone)} • Status: {m.status}
                    </p>
                  </div>

                  <div>
                    {isOpened ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-success text-on-success shadow-sm">
                        <CheckCircle2 size={13} aria-hidden="true" />
                        <span>Opened</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSendSingle(m)}
                        className="inline-flex min-h-11 items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-success hover:opacity-90 text-on-success shadow-sm motion-safe:transition-colors cursor-pointer"
                      >
                        <Send size={12} />
                        <span>Send WhatsApp</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-border bg-surface">
          <div className="flex items-center gap-1.5 text-xs text-text-secondary">
            <ShieldCheck size={14} className="text-success" />
            <span>Anti-spam click-to-chat protected</span>
          </div>

          <div className="flex items-center gap-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors">
              Close
            </button>
            {isComplete && (
              <button
                type="button"
                onClick={() => {
                  const count = members.length;
                  onComplete();
                  toast.success(`Cleared selection of ${count} members.`, { id: 'manager-members-bulk-wa-clear' });
                }}
                className="min-h-11 px-4 py-2 rounded-xl text-xs font-bold bg-success hover:opacity-90 text-on-success shadow-sm motion-safe:transition-colors cursor-pointer"
              >
                All Done & Clear Selection
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

