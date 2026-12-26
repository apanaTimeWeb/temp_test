'use client';

// RESPONSIBILITY: Rule 71 confirmation dialog for soft-deleting an asset from the register.

import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { useTranslations } from 'next-intl';

interface Props {
  assetCode: string;
  assetName: string;
  isSubmitting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function AdminAssetsRegisterDeleteDialog({ assetCode, assetName, isSubmitting, onCancel, onConfirm }: Props) {
  const t = useTranslations('ADMIN_ASSETS_REGISTER.MODAL_DELETE');
  return (
    <Dialog open onOpenChange={(nextOpen) => { if (!nextOpen && !isSubmitting) onCancel(); }}>
      <DialogContent className="relative w-full max-w-md rounded-xl border border-border bg-overlay p-6 shadow-dialog">
        <DialogTitle className="text-lg font-bold text-text-primary">{t('TITLE', { code: assetCode })}</DialogTitle>
        <DialogDescription className="mt-1 text-sm text-text-secondary">
          {t('DESCRIPTION', { name: assetName })}
        </DialogDescription>
        <DialogFooter className="mt-5 flex justify-end gap-3">
          <button type="button" onClick={onCancel} disabled={isSubmitting} className="min-h-11 rounded-lg border border-border bg-card px-4 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">{t('CANCEL')}</button>
          <button type="button" disabled={isSubmitting} data-testid="admin-asset-confirm-delete-btn" onClick={onConfirm} className="min-h-11 rounded-lg bg-danger px-4 py-2 text-xs font-semibold text-on-danger hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50">
            {t('CONFIRM')}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
