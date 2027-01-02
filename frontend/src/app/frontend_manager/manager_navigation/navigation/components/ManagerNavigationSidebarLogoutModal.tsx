'use client';
// RESPONSIBILITY: Render the manager logout confirmation modal with focus trap, Escape handling, and TanStack Query cache purge.

import { MANAGER_NAVIGATION_NAVIGATION_ROUTES } from '@/app/frontend_manager/manager_navigation/navigation/config/manager_navigation_navigation.url_config';
import type { ManagerNavigationSidebarLogoutModalProps } from '@/app/frontend_manager/manager_navigation/navigation/types/ManagerNavigationNavigationComponentTypes';
import { clearAuthState, revokeSessionBestEffort } from '@/lib/auth';
import { removeBrowserStorageItem } from '@/lib/browserStorage';
import { displayValue } from '@/lib/display_value';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { useQueryClient } from '@tanstack/react-query';
import { LogOut, Loader2, User } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export function ManagerNavigationSidebarLogoutModal({
  isOpen,
  onClose,
  userName,
  userEmail,
}: ManagerNavigationSidebarLogoutModalProps) {
  const tManagerUi = useTranslations('manager.manager_navigation.ui');
  const queryClient = useQueryClient();
  const logoutDialogRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  useModalScrollLock(isOpen && mounted);

  // Dependency rationale: mark client mount once so createPortal targets document.body safely after hydration.
  useEffect(() => {
    setMounted(true);
  }, []);

  // Dependency rationale: manage dialog focus trap, Escape key dismissal, and focus restoration while open.
  useEffect(() => {
    if (!isOpen || !mounted) return;
    const dialog = logoutDialogRef.current;
    if (!dialog) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const getFocusable = (): HTMLElement[] =>
      Array.from(
        dialog.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'),
      );
    (getFocusable()[0] ?? dialog).focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        if (!isLoggingOut) onClose();
        return;
      }
      if (event.key !== 'Tab') return;
      const items = getFocusable();
      if (!items.length) {
        event.preventDefault();
        dialog.focus();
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
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, [isOpen, onClose, mounted, isLoggingOut]);

  if (!isOpen || !mounted) return null;

  const handleConfirmLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await Promise.race([
        revokeSessionBestEffort('manager'),
        new Promise<void>((resolve) => {
          setTimeout(resolve, 2000);
        }),
      ]);
    } finally {
      queryClient.clear();
      clearAuthState('manager');
      removeBrowserStorageItem('manager_session');
      window.location.href = MANAGER_NAVIGATION_NAVIGATION_ROUTES.LOGIN;
    }
  };

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="manager-logout-title"
      aria-describedby="manager-logout-desc"
      className="fixed inset-0 z-30 flex items-center justify-center p-4"
      data-testid="manager-logout-overlay"
    >
      <div
        className="fixed inset-0 bg-overlay-backdrop backdrop-blur-md motion-safe:transition-opacity motion-safe:duration-200"
        onClick={() => { if (!isLoggingOut) onClose(); }}
        aria-hidden="true"
      />
      <div
        ref={logoutDialogRef}
        tabIndex={-1}
        className="mgr-logout-dialog-surface relative z-10 w-full max-w-sm rounded-xl border border-border bg-overlay p-6 text-text-primary shadow-dialog motion-safe:transition-all motion-safe:duration-200 focus:outline-none"
        data-testid="manager-logout-dialog"
      >
        <div className="flex flex-col items-center text-center">
          <div className="w-12 h-12 rounded-lg bg-danger-bg border border-border text-danger-text flex items-center justify-center mb-3">
            <LogOut size={18} strokeWidth={2} aria-hidden="true" />
          </div>
          <h2 id="manager-logout-title" className="text-text-primary text-section-title font-bold text-center">
            {tManagerUi('log_out_title')}
          </h2>
          <p id="manager-logout-desc" className="text-text-secondary text-body mt-1 text-center">
            {tManagerUi('log_out_description')}
          </p>
        </div>

        <div className="my-4 rounded-lg bg-card border border-border p-3 flex items-center gap-3">
          <div className="w-10 h-10 rounded-md bg-primary text-on-primary flex items-center justify-center" aria-hidden="true">
            <User size={18} strokeWidth={2} />
          </div>
          <div className="text-start flex-1 min-w-0">
            <p className="text-caption font-semibold text-text-primary truncate">
              {userName || tManagerUi('manager')}
            </p>
            <p className="text-badge text-text-secondary truncate">{displayValue(userEmail)}</p>
          </div>
          <span className="text-badge font-bold text-info-text bg-info-bg border border-border rounded px-1.5 py-0.5">
            {tManagerUi('role_badge_manager')}
          </span>
        </div>

        <div className="mt-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
          <button
            type="button"
            data-testid="manager-logout-cancel"
            disabled={isLoggingOut}
            onClick={onClose}
            className="min-h-11 border border-border rounded-md px-4 py-2 text-body text-text-secondary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            {tManagerUi('cancel')}
          </button>
          <button
            type="button"
            data-testid="manager-logout-confirm"
            disabled={isLoggingOut}
            aria-busy={isLoggingOut}
            onClick={() => void handleConfirmLogout()}
            className="min-h-11 min-w-28 bg-danger text-on-danger rounded-md px-4 py-2 text-body font-semibold hover:opacity-90 motion-safe:transition-colors cursor-pointer disabled:opacity-60 flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            {isLoggingOut ? (
              <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" />
            ) : (
              <LogOut size={18} strokeWidth={2} aria-hidden="true" />
            )}
            <span>{tManagerUi('log_out')}</span>
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
