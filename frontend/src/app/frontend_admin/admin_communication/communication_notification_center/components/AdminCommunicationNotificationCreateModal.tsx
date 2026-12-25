'use client';

// RESPONSIBILITY: Create Alert modal posting a persistent notification via POST /api/v1/admin/communication/notifications.
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { BellPlus } from 'lucide-react';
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
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [category, setCategory] = useState<CreateAdminNotificationInput['category']>('Operations');
  const [priority, setPriority] = useState<CreateAdminNotificationInput['priority']>('MEDIUM');
  const [actionLink, setActionLink] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setTitle('');
    setMessage('');
    setCategory('Operations');
    setPriority('MEDIUM');
    setActionLink('');
    setError(null);
  }, [open]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanMessage = message.trim();
    const cleanLink = actionLink.trim();

    if (!cleanTitle) {
      setError('Enter an alert title.');
      return;
    }
    if (!cleanMessage) {
      setError('Enter an alert message.');
      return;
    }
    if (cleanLink && !SAFE_LINK_RE.test(cleanLink)) {
      setError('Action link must be a safe internal path (e.g. /admin/admin_finance/finance_payments).');
      return;
    }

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
          Create Alert
        </DialogTitle>
        <DialogDescription className="mt-1 text-xs text-text-secondary">
          Send a persistent alert to {activeBranchName ? `${activeBranchName}` : 'all branches'}.
        </DialogDescription>

        <form onSubmit={(e) => { void handleSubmit(e); }} noValidate className="mt-4 space-y-3.5">
          <div className="space-y-1">
            <label htmlFor="admin-notif-create-title" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary">Title *</label>
            <input
              id="admin-notif-create-title"
              maxLength={160}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Fee Payment Overdue Alert"
              className="min-h-11 w-full rounded-xl border border-border bg-input px-3 py-2 text-sm text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="admin-notif-create-category" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary">Category</label>
              <select
                id="admin-notif-create-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as CreateAdminNotificationInput['category'])}
                className="min-h-11 w-full rounded-xl border border-border bg-input px-3 py-2 text-sm text-text-primary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              >
                <option value="Operations">Operations</option>
                <option value="Finance">Finance</option>
                <option value="CRM">CRM</option>
                <option value="Attendance">Attendance</option>
                <option value="General">General</option>
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="admin-notif-create-priority" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary">Priority</label>
              <select
                id="admin-notif-create-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as CreateAdminNotificationInput['priority'])}
                className="min-h-11 w-full rounded-xl border border-border bg-input px-3 py-2 text-sm text-text-primary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="admin-notif-create-message" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary">Message *</label>
            <textarea
              id="admin-notif-create-message"
              maxLength={4000}
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write clear details for your admin/operations team..."
              className="w-full rounded-xl border border-border bg-input px-3 py-2 text-sm text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="admin-notif-create-link" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary">Internal Action Link (optional)</label>
            <input
              id="admin-notif-create-link"
              maxLength={255}
              value={actionLink}
              onChange={(e) => setActionLink(e.target.value)}
              placeholder="/admin/admin_finance/finance_payments"
              className="min-h-11 w-full rounded-xl border border-border bg-input px-3 py-2 font-mono text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            />
          </div>

          {error && (
            <p role="alert" className="rounded-lg border border-danger bg-danger-bg px-3 py-2 text-xs font-medium text-danger-text">{error}</p>
          )}

          <DialogFooter className="flex justify-end gap-2.5 pt-2">
            <button type="button" disabled={isSaving} onClick={onClose} className="min-h-11 rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:opacity-50">
              Cancel
            </button>
            <button type="submit" disabled={isSaving} data-testid="admin-notif-create-submit-btn" className="min-h-11 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary shadow-card hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:opacity-50">
              {isSaving ? 'Sending...' : 'Create Alert'}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
