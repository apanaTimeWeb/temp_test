'use client';
// RESPONSIBILITY: Display complete telemetry, storage quotas, API volume, and administrator details in a Cyber-Luxury modal.

import React, { useEffect, useRef } from 'react';
import { X, Gauge, HardDrive, Users, Activity, MessageSquare, ShieldCheck, Mail, Calendar } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { displayValue } from '@/lib/display_value';
import type { UsageReportTableRecord } from '@/app/frontend_superadmin/superadmin_analytics/analytics_usage_reports/types/SuperadminAnalyticsUsageReportsTypes';
import { formatUsageNumber, formatStorageSize } from '@/app/frontend_superadmin/superadmin_analytics/analytics_usage_reports/utils/SuperadminAnalyticsUsageReportsFormatters';

interface Props {
  record: UsageReportTableRecord | null;
  onClose: () => void;
}

export function SuperadminAnalyticsUsageReportsDetailModal({ record, onClose }: Props) {
  const t = useTranslations('SUPERADMIN_ANALYTICS_USAGE_REPORTS');
  const locale = useLocale();
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!record) return;
    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeButtonRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [record, onClose]);

  if (!record) return null;

  const maskedEmail = record.adminEmail
    ? record.adminEmail.replace(/^(.{2})(.*)(?=@)/, '$1***')
    : '—';

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="usage-detail-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl p-6 sm:p-7 rounded-3xl border border-border bg-overlay text-text-primary shadow-dialog space-y-5 motion-safe:animate-in motion-safe:fade-in-50 motion-safe:zoom-in-95 max-h-[90vh] overflow-y-auto scrollbar-thin"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ── Modal Header ── */}
        <div className="flex items-center justify-between border-b border-border pb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-success-bg border border-border text-success-text flex items-center justify-center shadow-card shrink-0">
              <Gauge size={22} aria-hidden="true" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="usage-detail-modal-title" className="text-base sm:text-lg font-black text-text-primary tracking-tight">
                  {displayValue(record.libraryName)}
                </h2>
                <span className="font-mono text-xs font-bold text-success-text px-2 py-0.5 rounded-md bg-success-bg border border-border">
                  {displayValue(record.libraryCode)}
                </span>
              </div>
              <p className="text-xs text-text-secondary mt-0.5">
                {displayValue(record.branchName)} • <span className="text-text-primary">{displayValue(record.plan)}</span>
              </p>
            </div>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer motion-safe:transition-colors"
            aria-label={t('DETAIL_CLOSE_ARIA')}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {/* ── 4 Telemetry Stat Cards Grid ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          {/* Card 1: Members & Staff */}
          <div className="p-4 rounded-2xl bg-input border border-border space-y-1">
            <div className="flex items-center gap-1.5 text-info-text text-xs font-bold uppercase tracking-wider">
              <Users size={14} aria-hidden="true" />
              <span>{t('DETAIL_MEMBERS_STAFF')}</span>
            </div>
            <div className="text-lg sm:text-xl font-bold font-mono tabular-nums text-text-primary pt-1">
              {formatUsageNumber(record.membersCount, locale)}
            </div>
            <p className="text-xs text-text-secondary tabular-nums">
              {t('DETAIL_ACTIVE_STAFF', { count: record.staffCount })}
            </p>
          </div>

          {/* Card 2: Cloud Storage */}
          <div className="p-4 rounded-2xl bg-input border border-border space-y-1">
            <div className="flex items-center gap-1.5 text-purple-text text-xs font-bold uppercase tracking-wider">
              <HardDrive size={14} aria-hidden="true" />
              <span>{t('DETAIL_STORAGE_TITLE')}</span>
            </div>
            <div className="text-lg sm:text-xl font-bold font-mono tabular-nums text-purple-text pt-1">
              {formatStorageSize(record.storageMb)}
            </div>
            <p className="text-xs text-text-secondary">{t('DETAIL_STORAGE_SUB')}</p>
          </div>

          {/* Card 3: API Requests */}
          <div className="p-4 rounded-2xl bg-input border border-border space-y-1">
            <div className="flex items-center gap-1.5 text-warning-text text-xs font-bold uppercase tracking-wider">
              <Activity size={14} aria-hidden="true" />
              <span>{t('DETAIL_API_TITLE')}</span>
            </div>
            <div className="text-lg sm:text-xl font-bold font-mono tabular-nums text-warning-text pt-1">
              {formatUsageNumber(record.apiCalls, locale)}
            </div>
            <p className="text-xs text-text-secondary">{t('DETAIL_API_SUB')}</p>
          </div>

          {/* Card 4: Multi-Channel Messaging */}
          <div className="p-4 rounded-2xl bg-input border border-border space-y-1">
            <div className="flex items-center gap-1.5 text-success-text text-xs font-bold uppercase tracking-wider">
              <MessageSquare size={14} aria-hidden="true" />
              <span>{t('DETAIL_MESSAGING_TITLE')}</span>
            </div>
            <div className="text-lg sm:text-xl font-bold font-mono tabular-nums text-success-text pt-1">
              {t('DETAIL_WA_VALUE', { count: formatUsageNumber(record.whatsappCount, locale) })}
            </div>
            <p className="text-xs text-text-secondary font-mono tabular-nums">
              {t('DETAIL_SMS_SUB', { count: formatUsageNumber(record.smsCount, locale) })}
            </p>
          </div>
        </div>

        {/* ── Detailed Account & Administrator Meta ── */}
        <div className="p-4 rounded-2xl bg-input border border-border space-y-2.5 text-xs">
          <h3 className="text-xs font-bold uppercase tracking-wider text-primary-text flex items-center gap-1.5">
            <ShieldCheck size={13} aria-hidden="true" />
            <span>{t('DETAIL_ACCOUNT_TITLE')}</span>
          </h3>
          <div className="space-y-2">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1 py-1 border-b border-border">
              <span className="text-text-secondary flex items-center gap-1.5">
                <Mail size={12} aria-hidden="true" />
                <span>{t('DETAIL_ADMIN_LABEL')}</span>
              </span>
              <span className="font-medium text-text-primary">{displayValue(record.adminName)} ({maskedEmail})</span>
            </div>
            <div className="flex justify-between items-center py-1 border-b border-border">
              <span className="text-text-secondary">{t('DETAIL_TIER_LABEL')}</span>
              <span className="font-semibold text-info-text">{displayValue(record.plan)}</span>
            </div>
            <div className="flex justify-between items-center py-1 border-b border-border">
              <span className="text-text-secondary">{t('DETAIL_STATUS_LABEL')}</span>
              <span className={`px-2 py-0.5 rounded-full text-xs font-bold border ${
                record.status === 'ACTIVE'
                  ? 'bg-success-bg text-success-text border-border'
                  : 'bg-danger-bg text-danger-text border-border'
              }`}>
                {record.status}
              </span>
            </div>
            <div className="flex justify-between items-center py-1 border-b border-border">
              <span className="text-text-secondary">{t('DETAIL_PAYMENT_LABEL')}</span>
              <span className={`font-semibold ${
                record.paymentStatus === 'PAID' ? 'text-success-text' : 'text-danger-text'
              }`}>
                {record.paymentStatus}
              </span>
            </div>
            <div className="flex justify-between items-center py-1">
              <span className="text-text-secondary flex items-center gap-1.5">
                <Calendar size={12} aria-hidden="true" />
                <span>{t('DETAIL_SYNC_LABEL')}</span>
              </span>
              <span className="font-mono text-text-primary">{displayValue(record.lastActiveDate)}</span>
            </div>
          </div>
        </div>

        {/* ── Footer Actions ── */}
        <div className="flex items-center justify-end pt-2 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl text-xs font-bold bg-primary hover:bg-primary-hover text-on-primary motion-safe:transition-all cursor-pointer shadow-card motion-safe:active:scale-95"
          >
            {t('DETAIL_CLOSE')}
          </button>
        </div>
      </div>
    </div>
  );
}
