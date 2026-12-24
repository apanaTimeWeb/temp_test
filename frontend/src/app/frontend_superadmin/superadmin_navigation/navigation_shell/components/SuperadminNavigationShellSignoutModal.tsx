'use client';

import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { LogOut, Shield } from 'lucide-react';

interface SignoutModalProps {
  show: boolean;
  onClose: () => void;
  onConfirm: () => void;
  userName: string;
  userEmail?: string;
  userRole?: string;
  t: (key: string) => string;
}

export default function SuperadminNavigationShellSignoutModal({
  show,
  onClose,
  onConfirm,
  userName,
  userEmail,
  userRole = 'SUPERADMIN',
  t,
}: SignoutModalProps) {
  useEffect(() => {
    if (!show || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [show]);

  if (!show || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4"
      data-testid="superadmin-logout-overlay"
    >
      <div
        className="fixed inset-0 bg-overlay-backdrop backdrop-blur-md motion-safe:transition-opacity motion-safe:animate-in fade-in motion-safe:duration-200"
        onClick={onClose}
        aria-hidden="true"
      />
      <section
        className="relative z-10 w-full max-w-sm rounded-2xl border border-border bg-overlay p-6 text-text-primary shadow-dialog motion-safe:animate-in zoom-in-95 fade-in motion-safe:duration-200 focus:outline-none"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="superadmin-logout-title"
        aria-describedby="superadmin-logout-description"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault();
            onClose();
          }
        }}
        data-testid="superadmin-superadmin-navigation-shell-sidebar-section-line-75"
      >
        <div className="flex flex-col items-center text-center">
          <div className="w-12 h-12 rounded-xl bg-danger-bg border border-border text-danger-text flex items-center justify-center mb-3">
            <LogOut size={24} strokeWidth={2.2} aria-hidden="true" />
          </div>
          <h2 id="superadmin-logout-title" className="text-text-primary text-lg font-bold text-center">
            {t('COPY.LOG_OUT_2')}
          </h2>
          <p id="superadmin-logout-description" className="text-text-secondary text-sm mt-1 text-center">
            {t('COPY.ARE_YOU_SURE_YOU_WANT_TO_LOG_OUT_OF_THE_SUPER_ADMIN_PANEL')}
          </p>
        </div>

        <div className="my-4 rounded-xl bg-surface border border-border p-3 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary text-on-primary flex items-center justify-center shrink-0" aria-hidden="true">
            <Shield size={20} strokeWidth={2.2} />
          </div>
          <div className="text-left flex-1 min-w-0">
            <p className="text-xs font-semibold text-text-primary truncate">{userName}</p>
            <p className="text-xs text-text-secondary truncate">{userEmail || t('COPY.AUTHENTICATED_SESSION')}</p>
          </div>
          <span className="text-xs font-bold text-warning-text bg-warning-bg border border-border rounded px-1.5 py-0.5 shrink-0">
            {userRole}
          </span>
        </div>

        <div className="mt-4 flex items-center justify-end gap-2.5">
          <button
            type="button"
            autoFocus
            onClick={onClose}
            className="min-h-11 border border-border bg-surface rounded-lg px-4 py-2 text-sm text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
          >
            {t('COPY.CANCEL')}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="min-h-11 bg-danger text-on-danger rounded-lg px-4 py-2 text-sm font-semibold hover:opacity-90 motion-safe:transition-colors cursor-pointer flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <LogOut size={14} strokeWidth={2} aria-hidden="true" />
            <span>{t('COPY.LOG_OUT')}</span>
          </button>
        </div>
      </section>
    </div>,
    document.body
  );
}
