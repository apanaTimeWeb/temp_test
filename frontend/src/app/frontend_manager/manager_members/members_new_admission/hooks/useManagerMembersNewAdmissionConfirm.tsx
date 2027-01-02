'use client';

import { useManagerNewAdmissionDialogFocus } from '@/app/frontend_manager/manager_members/members_new_admission/hooks/ManagerMembersNewAdmissionDialogFocus';
import type { PendingConfirmation } from '@/app/frontend_manager/manager_members/members_new_admission/types/ManagerMembersNewAdmissionComponentTypes';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { useCallback,useId,useRef,useState } from 'react';



/** Feature-owned accessible confirmation UI; does not depend on host/global dialog state. */
export function useManagerMembersNewAdmissionConfirm() {
  const [pending, setPending] = useState<PendingConfirmation | null>(null);
  const pendingRef = useRef<PendingConfirmation | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const titleId = useId();

  const settle = useCallback((confirmed: boolean) => {
    const current = pendingRef.current;
    if (!current) return;
    pendingRef.current = null;
    setPending(null);
    current.resolve(confirmed);
    if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
      previousFocusRef.current.focus();
    }
  }, []);

  const confirm = useCallback((message: string, cancelLabel: string, continueLabel: string): Promise<boolean> => {
    if (pendingRef.current) return Promise.resolve(false);
    if (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement) {
      previousFocusRef.current = document.activeElement;
    }
    return new Promise<boolean>((resolve) => {
      const next = { message, cancelLabel, continueLabel, resolve };
      pendingRef.current = next;
      setPending(next);
    });
  }, []);

  useManagerNewAdmissionDialogFocus(dialogRef, () => settle(false), Boolean(pending));
  useModalScrollLock(Boolean(pending));

  const dialog = pending ? (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-page/80 p-4" data-testid="managermembersnewadmission-unsaved-confirm-overlay">
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-md rounded-xl border border-border bg-overlay p-6 shadow-dialog"
      >
        <h2 id={titleId} className="text-lg font-semibold text-text-primary">{pending.message}</h2>
        <div className="mt-6 flex flex-col-reverse justify-end gap-3 sm:flex-row">
          <button type="button" className="mgr-btn-ghost min-h-11" onClick={() => settle(false)} data-testid="managermembersnewadmission-unsaved-confirm-cancel">{pending.cancelLabel}</button>
          <button type="button" className="mgr-btn-primary min-h-11" onClick={() => settle(true)} data-testid="managermembersnewadmission-unsaved-confirm-continue">{pending.continueLabel}</button>
        </div>
      </div>
    </div>
  ) : null;

  return { confirm, dialog };
}
