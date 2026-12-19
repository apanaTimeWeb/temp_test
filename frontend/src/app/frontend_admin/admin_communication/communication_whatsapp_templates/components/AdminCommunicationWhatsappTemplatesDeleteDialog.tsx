'use client';
// RESPONSIBILITY: Confirmation dialog for soft-deleting a WhatsApp message template.

import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface AdminCommunicationWhatsappTemplatesDeleteDialogProps {
  targetTitle: string;
  isSaving: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function AdminCommunicationWhatsappTemplatesDeleteDialog({
  targetTitle,
  isSaving,
  onCancel,
  onConfirm,
}: AdminCommunicationWhatsappTemplatesDeleteDialogProps) {
  const t = useTranslations('ADMIN_COMMUNICATION');

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !isSaving) onCancel(); }}>
      <DialogContent className="relative w-full max-w-sm rounded-2xl border border-border bg-overlay p-6 text-text-primary shadow-dialog space-y-4">
        <DialogTitle className="text-base font-bold text-text-primary">
          {t('WHATSAPP_DELETE_TEMPLATE_CONFIRM', { title: targetTitle })}
        </DialogTitle>
        <DialogDescription className="text-xs text-text-secondary">
          {t('WHATSAPP_DELETE_TEMPLATE_DESC')}
        </DialogDescription>
        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            disabled={isSaving}
            onClick={onCancel}
            className="min-h-11 rounded-xl border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:opacity-50"
          >
            {t('WHATSAPP_BUTTON_CANCEL')}
          </button>
          <button
            type="button"
            disabled={isSaving}
            onClick={onConfirm}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-danger bg-danger-bg px-4 py-2 text-xs font-semibold text-danger-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:opacity-50"
          >
            {isSaving && <Loader2 size={13} className="motion-safe:animate-spin" aria-hidden="true" />}
            <span>{t('WHATSAPP_DELETE_TEMPLATE')}</span>
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default AdminCommunicationWhatsappTemplatesDeleteDialog;
