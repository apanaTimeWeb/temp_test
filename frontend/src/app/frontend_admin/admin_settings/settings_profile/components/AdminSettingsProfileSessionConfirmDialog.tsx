'use client';

// RESPONSIBILITY: Confirmation dialog for revoking an active admin session from settings_profile.

import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { useTranslations } from 'next-intl';

interface AdminSettingsProfileSessionConfirmDialogProps {
  open: boolean;
  isRevoking: boolean;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export function AdminSettingsProfileSessionConfirmDialog({
  open,
  isRevoking,
  confirmLabel,
  onCancel,
  onConfirm,
}: AdminSettingsProfileSessionConfirmDialogProps) {
  const t = useTranslations('ADMIN_PROFILE');
  if (!open) return null;
  return (
    <Dialog open onOpenChange={(nextOpen) => { if (!nextOpen && !isRevoking) onCancel(); }}>
      <DialogContent className="relative w-full max-w-md rounded-xl border border-border bg-overlay p-6 shadow-dialog">
        <DialogTitle className="text-lg font-bold text-text-primary">{t('REVOKE_SESSION_TITLE')}</DialogTitle>
        <DialogDescription className="mt-1 text-sm text-text-secondary">
          {t('REVOKE_SESSION_DESC')}
        </DialogDescription>
        <DialogFooter className="mt-5 flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={isRevoking}
            className="min-h-11 rounded-lg border border-border bg-card px-4 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover"
          >
            {t('BTN_CANCEL')}
          </button>
          <button
            type="button"
            disabled={isRevoking}
            data-testid="admin_profile-confirm-revoke-session-btn"
            onClick={onConfirm}
            className="min-h-11 rounded-lg bg-danger px-4 py-2 text-xs font-semibold text-on-primary hover:opacity-90 disabled:opacity-50"
          >
            {confirmLabel}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
