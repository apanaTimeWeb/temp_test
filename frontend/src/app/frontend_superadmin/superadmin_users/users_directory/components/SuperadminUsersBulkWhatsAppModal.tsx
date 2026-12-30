'use client';

import { useState, useMemo, useEffect } from 'react';
import { X, Send, CheckCircle2, MessageSquare, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import type { SuperadminUserData } from '@/app/frontend_superadmin/superadmin_users/users_directory/types/SuperadminUsersDirectoryTypes';
import { ModalPortal } from '@/components/ui/ModalPortal';

export interface SuperadminUsersBulkWhatsAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  users: readonly SuperadminUserData[];
  onRecordDispatch?: (payload: { userIds: string[]; message: string }) => Promise<unknown>;
  isRecordingDispatch?: boolean;
}

const PRESET_TEMPLATES = [
  {
    id: 'system_notice',
    title: 'System Announcement',
    text: 'Hello {name}, this is an important platform notification from SuperAdmin: Scheduled infrastructure maintenance is planned tonight. All services will remain uninterrupted.',
  },
  {
    id: 'security_2fa',
    title: '2FA Security Notice',
    text: 'Dear {name}, security audit reminder: Please ensure Two-Factor Authentication (2FA) is enabled on your {role} account for compliance and data protection.',
  },
  {
    id: 'onboarding',
    title: 'Admin Access Confirmation',
    text: 'Hello {name}, your role permissions for tenant/branch "{branch}" have been updated. Please log in to review your access privileges.',
  },
];

export default function SuperadminUsersBulkWhatsAppModal({
  isOpen,
  onClose,
  users,
  onRecordDispatch,
  isRecordingDispatch,
}: SuperadminUsersBulkWhatsAppModalProps) {
  const [template, setTemplate] = useState(PRESET_TEMPLATES[0].text);
  const [openedIds, setOpenedIds] = useState<Set<string>>(new Set());

  const progressPercent = useMemo(() => {
    if (users.length === 0) return 0;
    return Math.round((openedIds.size / users.length) * 100);
  }, [openedIds.size, users.length]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const sanitizePhone = (rawPhone?: string): string | null => {
    if (!rawPhone) return null;
    let digits = rawPhone.replace(/\D/g, '');
    if (!digits) return null;
    if (digits.length === 11 && digits.startsWith('0')) {
      digits = digits.slice(1);
    }
    if (digits.length === 10) return `91${digits}`;
    if (digits.length === 12 && digits.startsWith('91')) return digits;
    return digits.length >= 8 ? digits : null;
  };

  const handleOpenChat = (user: SuperadminUserData) => {
    const phone = sanitizePhone(user.phone);
    if (!phone) {
      toast.error(`No valid phone number on record for ${user.name || user.email}`, {
        id: `superadmin:users_directory:whatsapp-missing-phone:${user.id}`,
      });
      return;
    }
    const personalized = template
      .replace(/\{name\}/gi, user.name || 'User')
      .replace(/\{role\}/gi, user.role || 'Member')
      .replace(/\{branch\}/gi, user.branch || 'Main');
    const url = `https://wa.me/${phone}?text=${encodeURIComponent(personalized)}`;
    const popup = window.open(url, '_blank', 'noopener,noreferrer');
    if (popup) {
      popup.opener = null;
    }
    setOpenedIds((prev) => new Set(prev).add(user.id));
  };

  const handleOpenNextPending = () => {
    const nextPending = users.find((u) => !openedIds.has(u.id));
    if (nextPending) {
      handleOpenChat(nextPending);
    }
  };

  return (
    <ModalPortal><div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="superadmin-users-bulk-whatsapp-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border border-border bg-overlay shadow-dialog overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-6 py-4 bg-surface">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-success-bg text-success-text border border-success">
              <MessageSquare size={18} strokeWidth={2.2} />
            </div>
            <div>
              <h2 id="superadmin-users-bulk-whatsapp-title" className="text-base font-bold text-text-primary">
                SuperAdmin Broadcast on WhatsApp
              </h2>
              <p className="text-xs text-text-secondary">
                Contact selected administrators & managers ({users.length} recipient{users.length === 1 ? '' : 's'})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
            aria-label="Close WhatsApp dialog"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs sm:text-sm">
          {/* Template Selection */}
          <div>
            <label className="block text-xs font-semibold text-text-primary mb-2 uppercase tracking-wider">
              Select Message Template
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {PRESET_TEMPLATES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTemplate(t.text)}
                  className={`rounded-xl border p-2.5 text-left motion-safe:transition-all cursor-pointer ${
                    template === t.text
                      ? 'border-success bg-success-bg text-success-text font-semibold shadow-sm'
                      : 'border-border bg-surface text-text-secondary hover:text-text-primary hover:border-border-focus'
                  }`}
                >
                  <p className="text-xs font-semibold truncate">{t.title}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Message Textarea */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="superadmin-whatsapp-msg-editor" className="text-xs font-semibold text-text-primary uppercase tracking-wider">
                Message Content
              </label>
              <span className="text-xs text-text-secondary">
                Variables: <code className="text-primary-text">{"{name}"}</code>, <code className="text-primary-text">{"{role}"}</code>, <code className="text-primary-text">{"{branch}"}</code>
              </span>
            </div>
            <textarea maxLength={1000}
              id="superadmin-whatsapp-msg-editor"
              rows={4}
              value={template}
              onChange={(e) => setTemplate(e.target.value)}
              className="w-full rounded-xl border border-border bg-input p-3 text-xs text-text-primary placeholder:text-text-secondary focus:border-success focus:outline-none focus:ring-1 focus:ring-focus-ring motion-safe:transition-colors"
              placeholder="Type your WhatsApp notification message here..."
            />
          </div>

          {/* Progress bar */}
          <div className="rounded-xl border border-border bg-surface p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs font-medium">
              <span className="text-text-primary">Dispatch Progress</span>
              <span className="text-success-text font-bold">{openedIds.size} of {users.length} contacted ({progressPercent}%)</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-surface-hover">
              <div
                role="progressbar"
                aria-valuenow={Math.max(0, Math.min(100, Math.round(progressPercent)))}
                aria-valuemin={0}
                aria-valuemax={100}
                className="h-full bg-success motion-safe:transition-all motion-safe:duration-300 rounded-full"
                style={{ width: `${Math.max(0, Math.min(100, Math.round(progressPercent)))}%` }}
              />
            </div>
          </div>

          {/* Recipients List */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-text-primary uppercase tracking-wider">Recipients</span>
              <button
                type="button"
                onClick={handleOpenNextPending}
                disabled={openedIds.size >= users.length}
                className="inline-flex items-center gap-1.5 rounded-lg border border-success bg-success-bg px-2.5 py-1 text-xs font-semibold text-success-text hover:bg-surface-hover disabled:opacity-40 disabled:cursor-not-allowed motion-safe:transition-colors cursor-pointer"
              >
                <Send size={12} /> Open Next Pending
              </button>
            </div>
            <div className="max-h-52 overflow-y-auto space-y-1.5 rounded-xl border border-border bg-surface p-2 divide-y divide-border">
              {users.map((u) => {
                const isOpened = openedIds.has(u.id);
                return (
                  <div key={u.id} className="flex items-center justify-between p-2 hover:bg-surface-hover rounded-lg motion-safe:transition-colors pt-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary-subtle text-primary-text text-xs font-bold shrink-0">
                        {u.name.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-text-primary truncate">{u.name}</p>
                        <p className="text-xs text-text-secondary truncate">{u.email} · {u.role}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleOpenChat(u)}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold motion-safe:transition-all cursor-pointer ${
                        isOpened
                          ? 'border border-border bg-surface text-text-secondary hover:text-text-primary'
                          : 'border border-success bg-success-bg text-success-text hover:bg-surface-hover'
                      }`}
                    >
                      {isOpened ? (
                        <>
                          <CheckCircle2 size={12} className="text-success-text" />
                          <span>Sent</span>
                        </>
                      ) : (
                        <>
                          <ExternalLink size={12} />
                          <span>Open Chat</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-6 py-3.5 bg-surface">
          <span className="text-xs text-text-secondary">
            Messages open safely in WhatsApp Web or WhatsApp Desktop.
          </span>
          <div className="flex items-center gap-2">
            {onRecordDispatch && (
              <button
                type="button"
                disabled={Boolean(isRecordingDispatch) || users.length === 0 || !template.trim()}
                onClick={() =>
                  void onRecordDispatch({
                    userIds: users.map((u) => u.id),
                    message: template.trim(),
                  })
                }
                className="rounded-xl border border-success bg-success-bg px-3.5 py-2 text-xs font-semibold text-success-text hover:bg-surface-hover disabled:opacity-50 motion-safe:transition-colors cursor-pointer"
              >
                {isRecordingDispatch ? 'Recording...' : 'Record & Audit Broadcast'}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-border bg-surface-hover px-4 py-2 text-xs font-semibold text-text-primary hover:bg-surface motion-safe:transition-colors cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div></ModalPortal>
  );
}
