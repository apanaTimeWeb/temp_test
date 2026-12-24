'use client';
// RESPONSIBILITY: Accessible confirmation dialog before duplicating a branch record (replaces single-click clone / window.confirm).
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslations } from 'next-intl';
import { Copy, X } from 'lucide-react';
import type { SuperadminBranchRecord } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/types/SuperadminBranchesOverviewTypes';
import { useModalScrollLock } from '@/lib/useModalScrollLock';

interface SuperadminBranchesOverviewDuplicateModalProps {
  branch: SuperadminBranchRecord;
  isSubmitting: boolean;
  error?: string | null;
  onClose: () => void;
  onConfirm: (branch: SuperadminBranchRecord) => Promise<void> | void;
}

export default function SuperadminBranchesOverviewDuplicateModal({
  branch,
  isSubmitting,
  error,
  onClose,
  onConfirm,
}: SuperadminBranchesOverviewDuplicateModalProps) {
  const t = useTranslations('SUPERADMIN_BRANCHES.OVERVIEW');
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);
  useModalScrollLock(mounted);

  useEffect(() => {
    if (!mounted) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [mounted, isSubmitting, onClose]);

  if (!mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-4 overflow-y-auto motion-safe:animate-in fade-in motion-safe:duration-200"
      onMouseDown={(e) => { if (e.target === e.currentTarget && !isSubmitting) onClose(); }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="superadmin-branch-duplicate-title"
        className="relative w-full max-w-md rounded-2xl border border-border bg-overlay p-6 shadow-dialog text-text-primary motion-safe:animate-in zoom-in-95 motion-safe:duration-200 ease-out"
      >
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          aria-label={t('DUPLICATE_CLOSE_ARIA')}
          className="absolute top-4 right-4 text-text-secondary hover:text-text-primary p-1 rounded-lg hover:bg-surface-hover motion-safe:transition-colors cursor-pointer disabled:opacity-50"
        >
          <X size={18} strokeWidth={2} />
        </button>

        <div className="flex items-center gap-3 pb-4 border-b border-border">
          <div className="p-2.5 rounded-xl bg-primary-subtle border border-border text-primary-text">
            <Copy size={18} strokeWidth={2} />
          </div>
          <div>
            <h2 id="superadmin-branch-duplicate-title" className="text-base font-bold text-text-primary">
              {t('DUPLICATE_TITLE')}
            </h2>
            <p className="text-xs font-mono text-text-secondary">{branch.code}</p>
          </div>
        </div>

        <p className="my-4 text-xs leading-relaxed text-text-secondary">
          {t('DUPLICATE_MESSAGE', {
            name: branch.name,
            code: branch.code,
            library: branch.libraryName || branch.libraryId,
          })}
        </p>

        {error && (
          <p
            role="alert"
            data-testid="superadmin_branches_overview-duplicate-error"
            className="mb-4 rounded-xl border border-border bg-danger-bg px-3 py-2 text-xs font-semibold text-danger-text"
          >
            {error}
          </p>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            data-testid="superadmin_branches_overview-duplicate-cancel"
            className="min-h-11 px-4 py-2 rounded-xl border border-border bg-surface hover:bg-surface-hover text-xs font-semibold text-text-secondary hover:text-text-primary motion-safe:transition-colors cursor-pointer disabled:opacity-50"
          >
            {t('CANCEL')}
          </button>
          <button
            type="button"
            onClick={() => void onConfirm(branch)}
            disabled={isSubmitting}
            data-testid="superadmin_branches_overview-duplicate-confirm"
            className="min-h-11 px-5 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold hover:opacity-90 motion-safe:transition-opacity cursor-pointer disabled:opacity-60"
          >
            {isSubmitting ? t('DUPLICATE_CREATING') : t('DUPLICATE_CONFIRM')}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
