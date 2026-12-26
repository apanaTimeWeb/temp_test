'use client';

// RESPONSIBILITY: Create Alert modal posting a persistent notification via POST /api/v1/admin/communication/notifications.
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { BellPlus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

export interface CreateAdminNotificationInput {
  branchId?: string;
  title: string;
  message: string;
  category: 'Operations' | 'Finance' | 'CRM' | 'Attendance' | 'General';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  actionLink?: string;
}

interface AdminCommunicationNotificationCreateModalProps {
  open: boolean;
  isSaving: boolean;
  activeBranchId?: string;
  activeBranchName?: string;
  onClose: () => void;
  onSubmit: (payload: CreateAdminNotificationInput) => Promise<boolean>;
}

const SAFE_LINK_RE = /^\/admin\/(?!\/)[a-zA-Z0-9/_?&=-]*$/;

export function AdminCommunicationNotificationCreateModal({
  open,
  isSaving,
  activeBranchId,
  activeBranchName,
  onClose,
  onSubmit,
}: AdminCommunicationNotificationCreateModalProps) {
  const t = useTranslations('ADMIN_COMMUNICATION');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [category, setCategory] = useState<CreateAdminNotificationInput['category']>('Operations');
  const [priority, setPriority] = useState<CreateAdminNotificationInput['priority']>('MEDIUM');
  const [actionLink, setActionLink] = useState('');
  const [errorField, setErrorField] = useState<'title' | 'message' | 'actionLink' | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setTitle('');
    setMessage('');
    setCategory('Operations');
    setPriority('MEDIUM');
    setActionLink('');
    setErrorField(null);
    setError(null);
  }, [open]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanMessage = message.trim();
    const cleanLink = actionLink.trim();

    if (!cleanTitle) {
      setErrorField('title');
      setError(t('NOTIFICATION_CREATE_VALIDATION_TITLE'));
      return;
    }
    if (!cleanMessage) {
      setErrorField('message');
      setError(t('NOTIFICATION_CREATE_VALIDATION_MESSAGE'));
      return;
    }
    if (cleanLink && !SAFE_LINK_RE.test(cleanLink)) {
      setErrorField('actionLink');
      setError(t('NOTIFICATION_CREATE_VALIDATION_LINK'));
      return;
    }

    setErrorField(null);
    setError(null);
    const ok = await onSubmit({
      ...(activeBranchId ? { branchId: activeBranchId } : {}),
      title: cleanTitle,
      message: cleanMessage,
      category,
      priority,
      ...(cleanLink ? { actionLink: cleanLink } : {}),
    });
    if (ok) onClose();
  };

  return (
    <Dialog open onOpenChange={(nextOpen) => { if (!nextOpen && !isSaving) onClose(); }}>
      <DialogContent className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-overlay p-6 text-text-primary shadow-dialog">
        <DialogTitle className="flex items-center gap-2 text-lg font-bold text-text-primary">
          <BellPlus size={18} className="text-primary-text" aria-hidden="true" />
          {t('NOTIFICATION_CREATE_MODAL_TITLE')}
        </DialogTitle>
        <DialogDescription className="mt-1 text-xs text-text-secondary">
          {activeBranchName
            ? t('NOTIFICATION_CREATE_MODAL_DESC_BRANCH', { branch: activeBranchName })
            : t('NOTIFICATION_CREATE_MODAL_DESC_ALL')}
        </DialogDescription>

        <form onSubmit={(e) => { void handleSubmit(e); }} noValidate className="mt-4 space-y-3.5">
          <div className="space-y-1">
            <label htmlFor="admin-notif-create-title" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary">{t('NOTIFICATION_CREATE_FIELD_TITLE')}</label>
            <input
              id="admin-notif-create-title"
              maxLength={160}
              value={title}
              aria-invalid={errorField === 'title'}
              aria-describedby={errorField === 'title' ? 'admin-notif-create-error' : undefined}
              onChange={(e) => { setTitle(e.target.value); if (errorField === 'title') { setErrorField(null); setError(null); } }}
              placeholder={t('NOTIFICATION_CREATE_FIELD_TITLE_PLACEHOLDER')}
              className="min-h-11 w-full rounded-xl border border-border bg-input px-3 py-2 text-sm text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="admin-notif-create-category" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary">{t('NOTIFICATION_CREATE_FIELD_CATEGORY')}</label>
              <select
                id="admin-notif-create-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as CreateAdminNotificationInput['category'])}
                className="min-h-11 w-full rounded-xl border border-border bg-input px-3 py-2 text-sm text-text-primary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <option value="Operations">{t('FILTER_OPERATIONS')}</option>
                <option value="Finance">{t('FILTER_FINANCE')}</option>
                <option value="CRM">{t('FILTER_CRM')}</option>
                <option value="Attendance">{t('FILTER_ATTENDANCE')}</option>
                <option value="General">{t('FILTER_GENERAL')}</option>
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="admin-notif-create-priority" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary">{t('NOTIFICATION_CREATE_FIELD_PRIORITY')}</label>
              <select
                id="admin-notif-create-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as CreateAdminNotificationInput['priority'])}
                className="min-h-11 w-full rounded-xl border border-border bg-input px-3 py-2 text-sm text-text-primary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <option value="LOW">{t('PRIORITY_LOW')}</option>
                <option value="MEDIUM">{t('PRIORITY_MEDIUM')}</option>
                <option value="HIGH">{t('PRIORITY_HIGH')}</option>
                <option value="URGENT">{t('PRIORITY_URGENT')}</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="admin-notif-create-message" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary">{t('NOTIFICATION_CREATE_FIELD_MESSAGE')}</label>
            <textarea
              id="admin-notif-create-message"
              maxLength={4000}
              rows={3}
              value={message}
              aria-invalid={errorField === 'message'}
              aria-describedby={errorField === 'message' ? 'admin-notif-create-error' : undefined}
              onChange={(e) => { setMessage(e.target.value); if (errorField === 'message') { setErrorField(null); setError(null); } }}
              placeholder={t('NOTIFICATION_CREATE_FIELD_MESSAGE_PLACEHOLDER')}
              className="w-full rounded-xl border border-border bg-input px-3 py-2 text-sm text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="admin-notif-create-link" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary">{t('NOTIFICATION_CREATE_FIELD_LINK')}</label>
            <input
              id="admin-notif-create-link"
              maxLength={255}
              value={actionLink}
              aria-invalid={errorField === 'actionLink'}
              aria-describedby={errorField === 'actionLink' ? 'admin-notif-create-error' : undefined}
              onChange={(e) => { setActionLink(e.target.value); if (errorField === 'actionLink') { setErrorField(null); setError(null); } }}
              placeholder={t('NOTIFICATION_CREATE_FIELD_LINK_PLACEHOLDER')}
              className="min-h-11 w-full rounded-xl border border-border bg-input px-3 py-2 font-mono text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
          </div>

          {error && (
            <p id="admin-notif-create-error" role="alert" className="rounded-lg border border-danger bg-danger-bg px-3 py-2 text-xs font-medium text-danger-text">{error}</p>
          )}

          <DialogFooter className="flex justify-end gap-2.5 pt-2">
            <button type="button" disabled={isSaving} onClick={onClose} className="min-h-11 rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 cursor-pointer">
              {t('NOTIFICATION_CREATE_CANCEL')}
            </button>
            <button type="submit" disabled={isSaving} data-testid="admin-notif-create-submit-btn" className="min-h-11 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary shadow-card hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 cursor-pointer">
              {isSaving ? t('NOTIFICATION_CREATE_SENDING') : t('NOTIFICATION_CREATE_SUBMIT')}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
