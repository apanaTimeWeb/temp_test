'use client';

// DATA FLOW: Modal scroll lock + Escape/Tab focus trap + dirty-confirm guard -> SupportTicketsOverviewDetailPanel.
import { useCallback, useEffect, useRef } from 'react';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { SUPERADMIN_SUPPORT_TICKETS_DETAIL_PANEL_SELECTOR } from '@/app/frontend_superadmin/superadmin_support/support_tickets/constants/SuperadminSupportTicketsOverviewStaticConstants';

interface UseDialogFocusParams {
  isDirty: boolean;
  unsavedWarning: string;
  confirm: (message: string) => Promise<boolean>;
  onClose: () => void;
}

export function useSuperadminSupportTicketsDialogFocus({
  isDirty,
  unsavedWarning,
  confirm,
  onClose,
}: UseDialogFocusParams) {
  useModalScrollLock(true);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const isDirtyRef = useRef(isDirty);
  isDirtyRef.current = isDirty;
  const warningRef = useRef(unsavedWarning);
  warningRef.current = unsavedWarning;

  const requestClose = useCallback(async () => {
    if (isDirtyRef.current && !(await confirm(warningRef.current))) return;
    onClose();
  }, [confirm, onClose]);

  useEffect(() => {
    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusableElements = () =>
      Array.from<HTMLElement>(
        dialogRef.current?.querySelectorAll<HTMLElement>(SUPERADMIN_SUPPORT_TICKETS_DETAIL_PANEL_SELECTOR) ?? [],
      ).filter((item) => item.offsetParent !== null);
    focusableElements()[0]?.focus();

    const handleDialogKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) {
        event.preventDefault();
        void requestClose();
        return;
      }
      if (event.key !== 'Tab') return;
      const items = focusableElements();
      if (!items.length) {
        event.preventDefault();
        dialogRef.current?.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };

    document.addEventListener('keydown', handleDialogKeyDown);
    return () => {
      document.removeEventListener('keydown', handleDialogKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [requestClose]);

  return { dialogRef, requestClose };
}
