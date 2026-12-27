'use client';
// DATA FLOW: Modal open state + close callback -> focus trap, Escape dismissal, and focus restoration.

import { useEffect, type RefObject } from 'react';

/**
 * @description Traps Tab focus inside an open modal dialog, closes on Escape, and restores trigger focus on close.
 * @dependencies None (DOM standard APIs).
 * @edge-case Skips Escape dismissal when isBusy is true so in-flight financial mutations are not orphaned.
 */
export function useManagerAccountsDailySettlementDialogA11y(
  isOpen: boolean,
  dialogRef: RefObject<HTMLDivElement | null>,
  onClose: () => void,
  options?: { isBusy?: boolean; initialFocusRef?: RefObject<HTMLElement | null> },
): void {
  const isBusy = options?.isBusy ?? false;
  const initialFocusRef = options?.initialFocusRef;

  useEffect(() => {
    if (!isOpen) return;
    const previousFocus = document.activeElement as HTMLElement | null;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented && !isBusy) {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    initialFocusRef?.current?.focus();

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      previousFocus?.focus?.();
    };
  }, [isOpen, isBusy, onClose, dialogRef, initialFocusRef]);
}
