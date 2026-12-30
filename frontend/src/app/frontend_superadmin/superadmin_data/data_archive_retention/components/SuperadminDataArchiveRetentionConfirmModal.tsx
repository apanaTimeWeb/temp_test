// frontend/src/app/frontend_superadmin/superadmin_data/data_archive_retention/components/SuperadminDataArchiveRetentionConfirmModal.tsx
'use client';

/** @file SuperadminDataArchiveRetentionConfirmModal.tsx - Accessible confirmation dialog for Unarchive and Legal Hold actions. */

import React from 'react';
import { useTranslations } from 'next-intl';
import { ShieldAlert, RotateCcw, X } from 'lucide-react';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { ModalPortal } from '@/components/ui/ModalPortal';

export interface ArchiveConfirmState {
  kind: 'UNARCHIVE' | 'HOLD_APPLY' | 'HOLD_RELEASE';
  recordId: string;
  recordLabel: string;
}

interface ConfirmModalProps {
  state: ArchiveConfirmState | null;
  isBusy: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}

export function SuperadminDataArchiveRetentionConfirmModal({ state, isBusy, onClose, onConfirm }: ConfirmModalProps) {
  const t = useTranslations('SUPERADMIN_DATA_ARCHIVE_RETENTION');
  useModalScrollLock(Boolean(state));
  const [reason, setReason] = React.useState('');
  const prevFocusRef = React.useRef<HTMLElement | null>(null);

  React.useEffect(() => {
    if (!state) return;
    setReason(state.kind === 'HOLD_RELEASE' ? 'Statutory legal hold released by Superadmin' : 'Audited statutory hold review');
    prevFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !isBusy) { e.preventDefault(); onClose(); } };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); if (prevFocusRef.current?.isConnected) prevFocusRef.current.focus(); };
  }, [state, isBusy, onClose]);

  if (!state) return null;
  const needsReason = state.kind !== 'UNARCHIVE';
  const titleKey = state.kind === 'UNARCHIVE' ? 'confirm_unarchive_title' : state.kind === 'HOLD_APPLY' ? 'confirm_hold_apply_title' : 'confirm_hold_release_title';
  const descKey = state.kind === 'UNARCHIVE' ? 'confirm_unarchive_desc' : state.kind === 'HOLD_APPLY' ? 'confirm_hold_apply_desc' : 'confirm_hold_release_desc';
  const actionKey = state.kind === 'UNARCHIVE' ? 'confirm_unarchive_btn' : state.kind === 'HOLD_APPLY' ? 'confirm_hold_apply_btn' : 'confirm_hold_release_btn';

  return (
    <ModalPortal><div
      role="dialog"
      aria-modal="true"
      aria-labelledby="archive-confirm-title"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-xs"
      onMouseDown={(e) => { if (e.target === e.currentTarget && !isBusy) onClose(); }}
    >
      <div className="w-full max-w-md rounded-2xl bg-overlay border border-border shadow-dialog p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg border border-border ${state.kind === 'UNARCHIVE' ? 'bg-info-bg text-info-text' : 'bg-warning-bg text-warning-text'}`}>
              {state.kind === 'UNARCHIVE' ? <RotateCcw className="w-5 h-5" aria-hidden="true" /> : <ShieldAlert className="w-5 h-5" aria-hidden="true" />}
            </div>
            <div>
              <h3 id="archive-confirm-title" className="text-sm font-semibold text-text-primary">{t(titleKey)}</h3>
              <p className="text-xs text-text-secondary font-mono">{state.recordLabel}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('modal_close_aria')}
            className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <p className="text-xs text-text-secondary">{t(descKey)}</p>

        {needsReason && (
          <div>
            <label htmlFor="archive-confirm-reason" className="block text-xs font-medium text-text-primary mb-1">{t('confirm_reason_label')}</label>
            <input
              id="archive-confirm-reason"
              type="text"
              maxLength={300}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full min-h-11 px-3 py-2 text-xs rounded-lg border border-border bg-input text-text-primary focus:ring-2 focus:ring-focus-ring"
            />
          </div>
        )}

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            disabled={isBusy}
            className="min-h-11 px-4 py-2 text-xs font-medium text-text-primary bg-surface hover:bg-surface-hover border border-border rounded-lg cursor-pointer"
          >
            {t('modal_cancel')}
          </button>
          <button
            type="button"
            disabled={isBusy || (needsReason && reason.trim().length < 5)}
            onClick={() => onConfirm(reason.trim())}
            className="min-h-11 px-4 py-2 text-xs font-semibold text-on-primary bg-primary hover:bg-primary-hover disabled:opacity-50 rounded-lg cursor-pointer"
          >
            {t(actionKey)}
          </button>
        </div>
      </div>
    </div></ModalPortal>
  );
}
