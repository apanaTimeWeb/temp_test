'use client';
// RESPONSIBILITY: Render audited library profile overview, real organization contact metadata, and link to Branches Overview (no fabricated rows).
import React from 'react';
import Link from 'next/link';
import { IndianRupee, Building, Users, Mail, Phone, UserCheck, MapPin, ArrowUpRight, Globe } from 'lucide-react';
import { displayValue } from '@/lib/display_value';
import type { SuperadminLibrariesLibrary } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewTypes';
import { SuperadminLibrariesFormatMajorPreviewCurrency } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/utils/SuperadminLibrariesOverviewFormattingUtilities';
import { useTranslations, useLocale } from 'next-intl';

interface SuperadminLibrariesOverviewPanelViewContentProps {
  lib: SuperadminLibrariesLibrary;
  orgLoading?: boolean;
}

export default function SuperadminLibrariesOverviewPanelViewContent({
  lib,
  orgLoading = false,
}: SuperadminLibrariesOverviewPanelViewContentProps) {
  const t = useTranslations('SUPERADMIN_LIBRARIES');
  const locale = useLocale();
  const formattedAddress = [lib.address, lib.state, lib.postalCode].filter(Boolean).join(', ');

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-xl border border-border bg-success-bg flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-card">
        <div>
          <p className="text-xs font-bold text-success-text uppercase tracking-wider mb-1">
            {t('COPY.LIFETIME_REVENUE_SAMPLE')}
          </p>
          <p className="text-2xl font-black text-success-text flex items-center gap-1">
            <IndianRupee size={18} strokeWidth={2} />
            <span>{SuperadminLibrariesFormatMajorPreviewCurrency(lib.revenue, 'INR', locale)}</span>
          </p>
        </div>
        <div className="sm:text-right">
          <p className="text-xs font-bold text-text-secondary uppercase tracking-wider mb-1">
            {t('COPY.NEXT_RENEWAL')}
          </p>
          <span className="inline-block text-xs font-bold text-text-primary bg-card px-3 py-1.5 rounded-lg border border-border">
            {displayValue(lib.nextRenewal)}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl border border-border bg-surface">
          <div className="flex items-center gap-1.5 text-xs text-text-secondary mb-1">
            <Building size={14} className="text-primary-text" />
            <span>{t('COPY.ACTIVE_BRANCHES')}</span>
          </div>
          <p className="text-lg font-bold text-text-primary">{lib.branches}</p>
        </div>
        <div className="p-3.5 rounded-xl border border-border bg-surface">
          <div className="flex items-center gap-1.5 text-xs text-text-secondary mb-1">
            <Users size={14} className="text-info-text" />
            <span>{t('COPY.ACTIVE_STUDENTS')}</span>
          </div>
          <p className="text-lg font-bold text-text-primary">{lib.students?.toLocaleString() ?? 0}</p>
        </div>
        <div className="p-3.5 rounded-xl border border-border bg-surface">
          <div className="text-xs text-text-secondary mb-1">{t('COPY.PLAN_TYPE')}</div>
          <p className="text-sm font-bold text-purple-text">{lib.plan}</p>
        </div>
        <div className="p-3.5 rounded-xl border border-border bg-surface">
          <div className="text-xs text-text-secondary mb-1">GST / Tax Reg. No.</div>
          <p className="text-xs font-mono font-bold text-text-primary truncate">
            {orgLoading ? 'Loading...' : displayValue(lib.gstNumber)}
          </p>
        </div>
      </div>

      <div className="space-y-2.5 border-t border-border pt-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold text-text-secondary uppercase tracking-wider">{t('COPY.CONTACT_INFORMATION')}</h3>
          {orgLoading && <span className="text-xs text-text-secondary">Loading live contact details...</span>}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex items-center gap-3 p-3 rounded-xl border border-border bg-surface">
            <div className="p-2 rounded-lg bg-primary-subtle text-primary-text border border-border shrink-0">
              <Mail size={16} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-text-secondary">{t('COPY.EMAIL_ADDRESS')}</p>
              <p data-testid="superadmin_libraries_overview-view-email" className="text-xs font-semibold text-text-primary truncate">
                {orgLoading ? 'Loading...' : displayValue(lib.email)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 rounded-xl border border-border bg-surface">
            <div className="p-2 rounded-lg bg-success-bg text-success-text border border-border shrink-0">
              <Phone size={16} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-text-secondary">{t('COPY.PHONE_NUMBER')}</p>
              <p data-testid="superadmin_libraries_overview-view-phone" className="text-xs font-semibold text-text-primary truncate">
                {orgLoading ? 'Loading...' : displayValue(lib.phone)}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex items-center gap-3 p-3 rounded-xl border border-border bg-surface">
            <div className="p-2 rounded-lg bg-primary-subtle text-primary-text border border-border shrink-0">
              <UserCheck size={16} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-text-secondary">Organization Owner</p>
              <p data-testid="superadmin_libraries_overview-view-owner" className="text-xs font-semibold text-text-primary truncate">
                {orgLoading ? 'Loading...' : displayValue(lib.owner)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 rounded-xl border border-border bg-surface">
            <div className="p-2 rounded-lg bg-info-bg text-info-text border border-border shrink-0">
              <Globe size={16} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-text-secondary">Legal Business Name / Website</p>
              <p className="text-xs font-semibold text-text-primary truncate">
                {orgLoading ? 'Loading...' : displayValue(lib.legalBusinessName || lib.websiteUrl)}
              </p>
            </div>
          </div>
        </div>

        {formattedAddress && (
          <div className="flex items-start gap-3 p-3 rounded-xl border border-border bg-surface">
            <div className="p-2 rounded-lg bg-surface-hover text-primary-text border border-border shrink-0">
              <MapPin size={16} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-text-secondary">Registered Office Address</p>
              <p className="text-xs font-semibold text-text-primary whitespace-pre-line">{formattedAddress}</p>
            </div>
          </div>
        )}
      </div>

      <div className="space-y-2.5 border-t border-border pt-4">
        <div className="p-3.5 rounded-xl border border-border bg-surface flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-text-secondary">
            <Building size={16} className="text-primary-text shrink-0" />
            <span>Physical branches, schedules, seats, and lockers are managed in Branches Overview.</span>
          </div>
          <Link
            href="/superadmin/superadmin_branches/branches_overview"
            data-testid="superadmin_libraries_overview-view-branches-link"
            className="inline-flex items-center gap-1 font-bold text-primary-text hover:underline shrink-0"
          >
            <span>Open Branches Overview</span>
            <ArrowUpRight size={14} strokeWidth={2} />
          </Link>
        </div>
      </div>
    </div>
  );
}
