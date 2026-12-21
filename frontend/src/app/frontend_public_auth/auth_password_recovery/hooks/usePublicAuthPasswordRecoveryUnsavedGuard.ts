// DATA FLOW: RHF isDirty & requestAccepted -> usePublicAuthPasswordRecoveryUnsavedGuard -> beforeunload & leave dialog
'use client';

import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';

/**
 * Protects unsaved recovery input against browser exits and in-app navigation.
 * Traps Tab focus between dialog actions while open, supports Escape dismissal, and restores focus to the trigger link.
 */
export function usePublicAuthPasswordRecoveryUnsavedGuard(isDirty: boolean, requestAccepted: boolean) {
  const [confirmLeaveOpen, setConfirmLeaveOpen] = useState(false);
  const triggerRef = useRef<HTMLAnchorElement | null>(null);
  const cancelButtonRef = useRef<HTMLButtonElement | null>(null);
  const confirmButtonRef = useRef<HTMLButtonElement | null>(null);
  const shouldGuard = isDirty && !requestAccepted;

  // Register beforeunload guard only when form has unsaved edits before accepted submission.
  useEffect(() => {
    if (!shouldGuard || typeof window === 'undefined') return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [shouldGuard]);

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
      if (!shouldGuard) return;
      event.preventDefault();
      triggerRef.current = event.currentTarget;
      setConfirmLeaveOpen(true);
    },
    [shouldGuard],
  );

  return {
    confirmLeaveOpen,
    cancelButtonRef,
    confirmButtonRef,
    handleLeaveClick,
    closeLeaveDialog,
  };
}
