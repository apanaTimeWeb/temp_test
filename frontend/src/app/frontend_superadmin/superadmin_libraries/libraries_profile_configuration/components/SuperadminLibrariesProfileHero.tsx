'use client';
/** Responsibility: Hero header and identity telemetry bar for libraries_profile_configuration. */

import React from 'react';
import { AlertTriangle, Award, Check, RefreshCw, ShieldCheck, User } from 'lucide-react';
import { SuperadminLibrariesProfileConfigurationButton as Button } from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/components/SuperadminLibrariesProfileConfigurationButton';
import type { LibraryProfileRecord } from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/schemas/SuperadminLibrariesProfileConfigurationSchema';

interface SuperadminLibrariesProfileHeroProps {
  tCopy: (key: string, values?: Record<string, string | number>) => string;
  profileTelemetry: LibraryProfileRecord | null;
  isLoadingProfile: boolean;
  isRefreshingProfile: boolean;
  isSavingProfile: boolean;
  onRefresh: () => void;
}

export default function SuperadminLibrariesProfileHero({
  tCopy,
  profileTelemetry,
  isLoadingProfile,
  isRefreshingProfile,
  isSavingProfile,
  onRefresh,
}: SuperadminLibrariesProfileHeroProps) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-8 shadow-card">
      <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-5">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary-subtle border border-border text-primary-text shadow-xs">
            <User size={28} aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-text-primary">
                {tCopy('COPY.MY_PROFILE')}
              </h1>
              <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-border bg-success-bg px-2.5 py-0.5 text-xs font-semibold text-success-text">
                <span className="h-1.5 w-1.5 rounded-full bg-success motion-safe:animate-pulse" aria-hidden="true" />
                {profileTelemetry?.status ?? (isLoadingProfile ? tCopy('COPY.PROFILE_STATUS_LOADING') : tCopy('COPY.PROFILE_STATUS_ACTIVE'))}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-text-secondary mt-1 max-w-xl">
              {tCopy('COPY.PROFILE_HERO_SUBTITLE')}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            disabled={isRefreshingProfile || isSavingProfile}
            onClick={onRefresh}
            data-testid="superadmin_libraries_profile_configuration-refresh-btn"
            className="text-xs min-h-11 sm:min-h-9"
          >
            <RefreshCw size={14} className={isRefreshingProfile ? 'motion-safe:animate-spin' : ''} aria-hidden="true" />
            {isRefreshingProfile ? tCopy('COPY.PROFILE_REFRESHING') : tCopy('COPY.PROFILE_REFRESH')}
          </Button>
          {profileTelemetry?.status?.toUpperCase() === 'ACTIVE' && profileTelemetry?.mfaEnabled && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-success-bg px-3 py-1.5 text-xs font-semibold text-success-text shadow-xs">
              <ShieldCheck size={13} className="text-success-text" aria-hidden="true" />
              {tCopy('COPY.PROFILE_VERIFIED_BADGE')}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-primary-subtle px-3 py-1.5 text-xs font-semibold text-primary-text shadow-xs">
            <Award size={13} className="text-primary-text" aria-hidden="true" />
            {profileTelemetry?.role ?? tCopy('COPY.PROFILE_ROOT_AUTHORITY')}
          </span>
        </div>
      </div>

      {/* Quick Identity Telemetry Bar */}
      <div className="mt-6 pt-5 border-t border-border grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        <div>
          <span className="text-text-secondary block font-medium">{tCopy('COPY.PROFILE_ACCESS_ROLE')}</span>
          <span className="text-text-primary font-semibold mt-0.5 block">
            {profileTelemetry?.role ?? (isLoadingProfile ? tCopy('COPY.PROFILE_STATUS_LOADING') : 'SUPERADMIN')}
          </span>
        </div>
        <div>
          <span className="text-text-secondary block font-medium">{tCopy('COPY.PROFILE_2FA_PROTECTION')}</span>
          <span
            className={`font-semibold mt-0.5 flex items-center gap-1 ${
              isLoadingProfile
                ? 'text-text-secondary'
                : profileTelemetry?.mfaEnabled
                  ? 'text-success-text'
                  : 'text-warning-text'
            }`}
          >
            {isLoadingProfile ? null : profileTelemetry?.mfaEnabled ? (
              <Check size={12} aria-hidden="true" />
            ) : (
              <AlertTriangle size={12} aria-hidden="true" />
            )}
            {isLoadingProfile
              ? tCopy('COPY.PROFILE_CHECKING')
              : profileTelemetry?.mfaEnabled
                ? tCopy('COPY.PROFILE_MFA_ACTIVE', { method: profileTelemetry.mfaMethod || 'TOTP' })
                : tCopy('COPY.PROFILE_MFA_NOT_ENROLLED')}
          </span>
        </div>
        <div>
          <span className="text-text-secondary block font-medium">{tCopy('COPY.PROFILE_ACTIVE_SESSIONS')}</span>
          <span className="text-text-primary font-semibold mt-0.5 block">
            {isLoadingProfile
              ? tCopy('COPY.PROFILE_STATUS_LOADING')
              : (profileTelemetry?.activeSessionsTotal ?? profileTelemetry?.activeSessions?.length ?? 0) > 0
                ? tCopy('COPY.PROFILE_ACTIVE_SESSIONS_COUNT', {
                    count: profileTelemetry?.activeSessionsTotal ?? profileTelemetry?.activeSessions?.length ?? 0,
                  })
                : tCopy('COPY.PROFILE_JWT_SESSION')}
          </span>
        </div>
        <div>
          <span className="text-text-secondary block font-medium">{tCopy('COPY.PROFILE_REVISION_LABEL')}</span>
          <span className="text-primary-text font-semibold mt-0.5 block">
            {profileTelemetry
              ? tCopy('COPY.PROFILE_REVISION_VALUE', { revision: profileTelemetry.revision })
              : isLoadingProfile
                ? tCopy('COPY.PROFILE_STATUS_LOADING')
                : tCopy('COPY.PROFILE_PLATFORM_ROOT')}
          </span>
        </div>
      </div>
    </div>
  );
}
