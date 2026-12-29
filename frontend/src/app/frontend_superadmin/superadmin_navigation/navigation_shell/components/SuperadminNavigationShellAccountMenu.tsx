'use client';
// RESPONSIBILITY: Account profile trigger and dropdown menu extracted from SuperadminNavigationShellHeader.
// FLOW: SuperadminNavigationShellHeader -> SuperadminNavigationShellAccountMenu -> profile route / density toggle / logout trigger.

import React from 'react';
import Link from 'next/link';
import { ChevronDown, LogOut, Shield, User } from 'lucide-react';
import { SUPERADMIN_NAVIGATION_ROUTES } from '@/app/frontend_superadmin/superadmin_navigation/navigation_shell/config/superadmin_navigation_routes';
import type { SuperadminNavigationDensity } from '@/app/frontend_superadmin/superadmin_navigation/navigation_shell/utils/SuperadminNavigationShellDensityStorage';

interface AccountMenuProps {
  accountRef: React.RefObject<HTMLDivElement>;
  accountOpen: boolean;
  setAccountOpen: React.Dispatch<React.SetStateAction<boolean>>;
  greeting: string;
  userName: string;
  userEmail: string;
  userRole: string;
  userStatus: string;
  density: SuperadminNavigationDensity;
  onDensityChange: (nextDensity: SuperadminNavigationDensity) => void;
  onOpenLogout: (trigger: HTMLButtonElement) => void;
  t: (key: string) => string;
}

export default function SuperadminNavigationShellAccountMenu({
  accountRef,
  accountOpen,
  setAccountOpen,
  greeting,
  userName,
  userEmail,
  userRole,
  userStatus,
  density,
  onDensityChange,
  onOpenLogout,
  t,
}: AccountMenuProps) {
  return (
    <div
      className="relative"
      ref={accountRef}
      onMouseEnter={() => setAccountOpen(true)}
      onMouseLeave={() => setAccountOpen(false)}
    >
      <button
        type="button"
        className="sa-avatar-wrapper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
        onClick={() => setAccountOpen((o) => !o)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setAccountOpen((o) => !o);
          } else if (e.key === 'Escape') {
            setAccountOpen(false);
          }
        }}
        aria-expanded={accountOpen}
        aria-haspopup="true"
        aria-label={t('COPY.SUPER_ADMIN')}
        data-testid="superadmin-navigation-header-account-11"
      >
        <div
          className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center font-bold text-xs shadow-card shrink-0"
          aria-hidden="true"
        >
          <Shield size={17} strokeWidth={2.2} />
        </div>
        <div className="sa-avatar-details hidden sm:flex">
          <span>{greeting}</span>
          <strong>{userName}</strong>
        </div>
        <ChevronDown
          size={13}
          className={`sa-avatar-chevron ${accountOpen ? 'sa-avatar-chevron--open' : ''}`}
          aria-hidden="true"
        />
      </button>

      {accountOpen && (
        <div className="sa-header-account-dropdown" role="menu">
          <div className="p-3 border-b border-border flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary text-on-primary flex items-center justify-center shrink-0" aria-hidden="true">
              <Shield size={20} strokeWidth={2.2} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-text-primary truncate">{userName}</p>
              <p className="text-xs text-text-secondary truncate">{userEmail || t('COPY.AUTHENTICATED_SESSION')}</p>
            </div>
          </div>

          <div className="flex flex-col gap-1.5 py-2 px-3 text-xs border-b border-border">
            <div className="flex items-center justify-between text-text-secondary">
              <span>{t('COPY.ROLE_LABEL')}</span>
              <span className="font-semibold text-warning-text">{userRole}</span>
            </div>
            <div className="flex items-center justify-between text-text-secondary">
              <span>{t('COPY.STATUS_LABEL')}</span>
              <span className="inline-flex items-center gap-1.5 text-success-text font-medium text-xs">
                <span className="w-1.5 h-1.5 rounded-full bg-success motion-safe:animate-pulse" aria-hidden="true" />
                {userStatus}
              </span>
            </div>
            <div className="flex items-center justify-between text-text-secondary pt-1">
              <span>{t('COPY.TABLE_DENSITY_LABEL')}</span>
              <button
                type="button"
                onClick={() => onDensityChange(density === 'compact' ? 'comfortable' : 'compact')}
                className="min-h-11 sm:min-h-7 rounded border border-border bg-surface px-2 py-0.5 text-xs font-semibold text-primary-text hover:bg-surface-hover cursor-pointer"
                data-testid="superadmin-navigation-header-density-toggle"
              >
                {density === 'compact' ? t('COPY.DENSITY_COMPACT') : t('COPY.DENSITY_COMFORTABLE')}
              </button>
            </div>
          </div>

          <Link
            href={SUPERADMIN_NAVIGATION_ROUTES.profile_overview}
            className="sa-header-account-item"
            onClick={() => setAccountOpen(false)}
            data-testid="superadmin-navigation-header-profile-12"
          >
            <User size={14} strokeWidth={2} aria-hidden="true" />
            <span>{t('COPY.MY_PROFILE')}</span>
          </Link>

          <div className="sa-header-account-divider" />

          <button
            type="button"
            className="sa-header-account-item sa-header-account-item--danger"
            onClick={(e) => onOpenLogout(e.currentTarget as HTMLButtonElement)}
            data-testid="superadmin-navigation-header-logout-13"
          >
            <LogOut size={14} strokeWidth={2} aria-hidden="true" />
            <span>{t('COPY.LOG_OUT')}</span>
          </button>
        </div>
      )}
    </div>
  );
}
