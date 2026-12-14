'use client';

import React from 'react';
import {
  IndianRupee, Building, Users, Mail, Phone, UserCheck, MapPin
} from 'lucide-react';
import type { SuperadminLibrariesLibrary } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewTypes';
import { SuperadminLibrariesFormatMajorPreviewCurrency } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/utils/SuperadminLibrariesOverviewFormattingUtilities';
import { useTranslations, useLocale } from 'next-intl';

interface SuperadminLibrariesOverviewPanelViewContentProps {
  lib: SuperadminLibrariesLibrary;
}

export default function SuperadminLibrariesOverviewPanelViewContent({
  lib,
}: SuperadminLibrariesOverviewPanelViewContentProps) {
  const t = useTranslations('SUPERADMIN_LIBRARIES');
  const locale = useLocale();

  return (
    <div className="space-y-4">
      {/* Lifetime Revenue & Renewal Banner */}
      <div className="p-4 rounded-xl border border-border bg-success-bg flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-card">
        <div>
          <p className="text-xs font-bold text-success-text uppercase tracking-wider mb-1">
            {t('COPY.LIFETIME_REVENUE_SAMPLE')}
          </p>
          <p className="text-2xl font-black text-success-text flex items-center gap-1">
            <IndianRupee size={22} />
            <span>{SuperadminLibrariesFormatMajorPreviewCurrency(lib.revenue, 'INR', locale)}</span>
          </p>
        </div>
        <div className="sm:text-right">
          <p className="text-xs font-bold text-text-secondary uppercase tracking-wider mb-1">
            {t('COPY.NEXT_RENEWAL')}
          </p>
          <span className="inline-block text-xs font-bold text-text-primary bg-card px-3 py-1.5 rounded-lg border border-border">
            {lib.nextRenewal}
          </span>
        </div>
      </div>

      {/* 4 KPI Quick Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl border border-border bg-surface">
          <div className="flex items-center gap-1.5 text-xs text-text-secondary mb-1">
            <Building size={13} className="text-primary-text" />
            <span>{t('COPY.ACTIVE_BRANCHES')}</span>
          </div>
          <p className="text-lg font-bold text-text-primary">{lib.branches}</p>
        </div>

        <div className="p-3.5 rounded-xl border border-border bg-surface">
          <div className="flex items-center gap-1.5 text-xs text-text-secondary mb-1">
            <Users size={13} className="text-info-text" />
            <span>{t('COPY.ACTIVE_STUDENTS')}</span>
          </div>
          <p className="text-lg font-bold text-text-primary">{lib.students?.toLocaleString() ?? 0}</p>
        </div>

        <div className="p-3.5 rounded-xl border border-border bg-surface">
          <div className="text-xs text-text-secondary mb-1">{t('COPY.PLAN_TYPE')}</div>
          <p className="text-sm font-bold text-purple-text">{lib.plan}</p>
        </div>

        <div className="p-3.5 rounded-xl border border-border bg-surface">
          <div className="text-xs text-text-secondary mb-1">{t('COPY.SAMPLE_GST_IDENTIFIER')}</div>
          <p className="text-xs font-mono font-bold text-text-primary truncate">{lib.gstNumber}</p>
        </div>
      </div>

      {/* Contact Information Cards */}
      <div className="space-y-2.5 border-t border-border pt-4">
        <h3 className="text-xs font-bold text-text-secondary uppercase tracking-wider">{t('COPY.CONTACT_INFORMATION')}</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex items-center gap-3 p-3 rounded-xl border border-border bg-surface">
            <div className="p-2 rounded-lg bg-primary-subtle text-primary-text border border-border shrink-0">
              <Mail size={15} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-text-secondary">{t('COPY.EMAIL_ADDRESS')}</p>
              <p className="text-xs font-semibold text-text-primary truncate">{lib.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 rounded-xl border border-border bg-surface">
            <div className="p-2 rounded-lg bg-success-bg text-success-text border border-border shrink-0">
              <Phone size={15} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-text-secondary">{t('COPY.PHONE_NUMBER')}</p>
              <p className="text-xs font-semibold text-text-primary truncate">{lib.phone}</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 p-3 rounded-xl border border-border bg-surface">
          <div className="p-2 rounded-lg bg-primary-subtle text-primary-text border border-border shrink-0">
            <UserCheck size={15} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-text-secondary">Library Primary Administrator</p>
            <p className="text-xs font-semibold text-text-primary">{lib.owner}</p>
          </div>
        </div>
      </div>

      {/* Multi-Branch Infrastructure Breakdown (1 Admin -> N Branches) */}
      <div className="space-y-2.5 border-t border-border pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-bold text-text-secondary uppercase tracking-wider flex items-center gap-1.5">
            <Building size={13} className="text-primary-text" />
            <span>Managed Branches ({lib.branches})</span>
          </h3>
          <span className="text-xs font-semibold text-primary-text bg-primary-subtle border border-border px-2 py-0.5 rounded-full">
            Multi-Branch Network
          </span>
        </div>

        <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
          {Array.from({ length: lib.branches }, (_, idx) => {
            const branchName = idx === 0 ? `${lib.name} - Central Campus` : `${lib.name} - Branch #${idx + 1}`;
            const branchCity = idx === 0 ? lib.location : `${lib.location} Zone ${idx + 1}`;
            const branchSeats = Math.round(lib.students / Math.max(1, lib.branches)) || 120;
            const managerName = idx === 0 ? `${lib.owner} (Owner)` : `Branch Manager #${idx + 1}`;
            return (
              <div key={`br-${lib.id}-${idx}`} className="p-3 rounded-xl border border-border bg-surface flex items-center justify-between gap-3 hover:border-border-focus motion-safe:transition-colors">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-text-primary truncate">{branchName}</p>
                  <div className="flex items-center gap-2 mt-1 text-xs text-text-secondary flex-wrap">
                    <span className="flex items-center gap-1">
                      <MapPin size={10} className="text-primary-text" /> {branchCity}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Users size={10} className="text-info-text" /> {branchSeats} Seats
                    </span>
                    <span>•</span>
                    <span className="text-xs text-text-secondary">{managerName}</span>
                  </div>
                </div>
                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-bold bg-success-bg text-success-text border border-border shrink-0">
                  Active
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
