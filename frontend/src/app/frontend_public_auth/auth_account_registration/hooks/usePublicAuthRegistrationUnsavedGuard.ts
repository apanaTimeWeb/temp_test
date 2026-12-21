// DATA FLOW: RHF isDirty -> usePublicAuthRegistrationUnsavedGuard -> beforeunload & accessible leave dialog state
'use client';

import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';

/**
 * Protects unsaved registration form input against browser exits and in-app leave link clicks.
 * Traps Tab focus between dialog actions while open, handles Escape dismissal, and restores focus to the trigger link.
 */
export function usePublicAuthRegistrationUnsavedGuard(isDirty: boolean) {
  const [confirmLeaveOpen, setConfirmLeaveOpen] = useState(false);
  const triggerRef = useRef<HTMLAnchorElement | null>(null);
  const cancelButtonRef = useRef<HTMLButtonElement | null>(null);
  const confirmButtonRef = useRef<HTMLButtonElement | null>(null);

  // Register beforeunload guard only when the form has unsaved edits; isDirty is the complete dependency set.
  useEffect(() => {
    if (!isDirty || typeof window === 'undefined') return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  const closeLeaveDialog = useCallback(() => {
    setConfirmLeaveOpen(false);
    triggerRef.current?.focus();
  }, []);

  // Move focus into the leave dialog, trap Tab between its two actions, and close on Escape.
  useEffect(() => {
    if (!confirmLeaveOpen || typeof window === 'undefined') return;
    cancelButtonRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeLeaveDialog();
        return;
      }
      if (event.key === 'Tab') {
        const first = cancelButtonRef.current;
        const last = confirmButtonRef.current;
        if (!first || !last) return;
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [confirmLeaveOpen, closeLeaveDialog]);

  const handleLeaveClick = useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
      if (!isDirty) return;
      event.preventDefault();
      triggerRef.current = event.currentTarget;
      setConfirmLeaveOpen(true);
    },
    [isDirty],
  );

  return {
    confirmLeaveOpen,
    cancelButtonRef,
    confirmButtonRef,
    handleLeaveClick,
    closeLeaveDialog,
  };
}
