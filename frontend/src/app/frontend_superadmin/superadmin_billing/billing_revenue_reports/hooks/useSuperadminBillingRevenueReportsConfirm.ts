// RESPONSIBILITY: Accessible confirmation dialog hook for financial late-fee actions (Rule 71; native dialog, no browser popups).
'use client';

import { useCallback } from 'react';
import { useTranslations } from 'next-intl';

export interface RevenueConfirmOptions {
  title?: string;
  cancelLabel?: string;
  confirmLabel?: string;
  destructive?: boolean;
}

export function useSuperadminBillingRevenueReportsConfirm() {
  const t = useTranslations('SUPERADMIN_BILLING_REVENUE_REPORTS');

  return useCallback((message: string, options: RevenueConfirmOptions = {}): Promise<boolean> => {
    if (typeof document === 'undefined') return Promise.resolve(false);
    const title = options.title ?? t('CONFIRM_TITLE');
    const cancelLabel = options.cancelLabel ?? t('CONFIRM_CANCEL');
    const confirmLabel = options.confirmLabel ?? t('CONFIRM_APPLY');
    const previousActive = document.activeElement instanceof HTMLElement ? document.activeElement : null;

    return new Promise<boolean>((resolve) => {
      const dialog = document.createElement('dialog');
      dialog.className =
        'rounded-2xl border border-border bg-overlay p-6 text-text-primary shadow-dialog backdrop:bg-overlay-backdrop max-w-md w-full';
      dialog.setAttribute('aria-labelledby', 'revenue-confirm-title');
      dialog.setAttribute('aria-modal', 'true');

      const heading = document.createElement('h2');
      heading.id = 'revenue-confirm-title';
      heading.className = 'text-base font-bold text-text-primary';
      heading.textContent = title;

      const body = document.createElement('p');
      body.className = 'mt-2 text-sm text-text-secondary';
      body.textContent = message;

      const actions = document.createElement('div');
      actions.className = 'mt-5 flex flex-col-reverse sm:flex-row sm:justify-end gap-2';

      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className =
        'min-h-11 rounded-xl border border-border bg-input px-4 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover cursor-pointer';
      cancelBtn.textContent = cancelLabel;

      const confirmBtn = document.createElement('button');
      confirmBtn.type = 'button';
      confirmBtn.className = options.destructive
        ? 'min-h-11 rounded-xl bg-danger px-4 py-2 text-xs font-semibold text-on-danger hover:opacity-90 cursor-pointer'
        : 'min-h-11 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-primary-hover cursor-pointer';
      confirmBtn.textContent = confirmLabel;

      const handleEscape = (event: KeyboardEvent) => {
        if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation();
          finish(false);
        }
      };
      let settled = false;
      const finish = (result: boolean) => {
        if (settled) return;
        settled = true;
        dialog.removeEventListener('keydown', handleEscape);
        if (typeof dialog.close === 'function' && dialog.open) dialog.close();
        dialog.remove();
        if (previousActive && document.contains(previousActive)) previousActive.focus();
        resolve(result);
      };

      cancelBtn.addEventListener('click', () => finish(false));
      confirmBtn.addEventListener('click', () => finish(true));
      dialog.addEventListener('cancel', (event) => { event.preventDefault(); finish(false); });
      dialog.addEventListener('click', (event) => { if (event.target === dialog) finish(false); });
      dialog.addEventListener('keydown', handleEscape);
      actions.append(cancelBtn, confirmBtn);
      dialog.append(heading, body, actions);
      document.body.appendChild(dialog);
      let opened = false;
      try {
        if (typeof dialog.showModal === 'function') {
          dialog.showModal();
          opened = true;
        }
      } catch {
        opened = false;
      }
      if (!opened) {
        dialog.className =
          'fixed inset-0 z-30 m-auto h-fit rounded-2xl border border-border bg-overlay p-6 text-text-primary shadow-dialog max-w-md w-full';
        dialog.setAttribute('role', 'dialog');
        dialog.setAttribute('open', '');
      }
      cancelBtn.focus();
    });
  }, [t]);
}
