'use client';
// RESPONSIBILITY: Render hero header and live KPI cards for Platform Notices with Cyber-Luxury styling.
// FLOW: SuperadminCommunicationNoticesPageClient -> SuperadminCommunicationNoticesHeader.

import React from 'react';
import { Bell, CheckCircle2, Clock, Download, FileSpreadsheet, Plus, Printer, Radio, RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface NoticesHeaderProps {
  stats: { total: number; active: number; expired: number };
  matchedCount: number;
  isFetching?: boolean;
  onRefresh?: () => void;
  onOpenAdd: () => void;
  onExportCsv: () => void;
  onExportExcel?: () => void;
  onPrint?: () => void;
}

export function SuperadminCommunicationNoticesHeader({
  stats,
  matchedCount,
  isFetching = false,
  onRefresh,
  onOpenAdd,
  onExportCsv,
  onExportExcel,
  onPrint,
}: NoticesHeaderProps) {
  const tCopy = useTranslations('SUPERADMIN_COMMUNICATION');

  return (
    <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-card border border-border p-5 sm:p-7 shadow-card">
      {/* Title & Action Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative z-10">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-info-bg border border-border text-info-text text-xs font-semibold mb-3 shadow-xs">
            <span className="w-2 h-2 rounded-full bg-info motion-safe:animate-pulse" />
            <Radio className="w-3.5 h-3.5" />
            <span>{tCopy('COPY.NOTICES_BADGE_ACTIVE')}</span>
          </div>
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-black tracking-tight text-text-primary flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-info-bg border border-border text-info-text">
              <Bell className="w-6 h-6" aria-hidden="true" />
            </div>
            <span>{tCopy('COPY.NOTICES')}</span>
          </h1>
          <p className="text-xs sm:text-sm text-text-secondary mt-1 max-w-2xl leading-relaxed">
            {tCopy('COPY.NOTICES_SUBTITLE')}
          </p>
        </div>

        {/* Global Toolbar Buttons */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isFetching}
              aria-label={tCopy('COPY.NOTICES_REFRESH_ARIA')}
              className="inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 rounded-xl bg-surface border border-border hover:bg-surface-hover text-text-primary text-xs font-medium motion-safe:transition-all shadow-sm cursor-pointer motion-safe:active:scale-95 disabled:opacity-50"
              title={tCopy('COPY.NOTICES_REFRESH_ARIA')}
            >
              <RefreshCw className={`w-4 h-4 text-primary-text ${isFetching ? 'motion-safe:animate-spin' : ''}`} aria-hidden="true" />
              <span>{isFetching ? tCopy('COPY.NOTICES_REFRESHING') : tCopy('COPY.NOTICES_REFRESH')}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 rounded-xl bg-surface border border-border hover:bg-surface-hover text-text-primary text-xs font-medium motion-safe:transition-all shadow-sm cursor-pointer motion-safe:active:scale-95"
            title={tCopy('COPY.NOTICES_EXPORT_CSV_TITLE')}
          >
            <Download className="w-4 h-4 text-info-text" aria-hidden="true" />
            <span>{tCopy('COPY.NOTICES_EXPORT_CSV')}</span>
          </button>
          {onExportExcel && (
            <button
              type="button"
              onClick={onExportExcel}
              className="inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 rounded-xl bg-surface border border-border hover:bg-surface-hover text-text-primary text-xs font-medium motion-safe:transition-all shadow-sm cursor-pointer motion-safe:active:scale-95"
              title={tCopy('COPY.NOTICES_EXPORT_EXCEL_TITLE')}
            >
              <FileSpreadsheet className="w-4 h-4 text-success-text" aria-hidden="true" />
              <span>{tCopy('COPY.NOTICES_EXPORT_EXCEL')}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onPrint ?? (() => window.print())}
            className="inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 rounded-xl bg-surface border border-border hover:bg-surface-hover text-text-secondary text-xs font-medium motion-safe:transition-all shadow-sm cursor-pointer motion-safe:active:scale-95"
            title={tCopy('COPY.NOTICES_PRINT_TITLE')}
          >
            <Printer className="w-4 h-4 text-text-secondary" aria-hidden="true" />
            <span>{tCopy('COPY.NOTICES_PRINT')}</span>
          </button>
          <button
            type="button"
            onClick={onOpenAdd}
            className="inline-flex min-h-11 items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-bold shadow-sm motion-safe:transition-all motion-safe:active:scale-95 cursor-pointer"
            data-testid="superadmin-communication-communication-notices-post-notice-15"
          >
            <Plus size={15} />
            <span>{tCopy('COPY.POST_NOTICE')}</span>
          </button>
        </div>
      </div>

      {/* Live KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6 pt-6 border-t border-border relative z-10">
        {/* 1. Total Notices */}
        <div className="group relative overflow-hidden rounded-2xl border border-border bg-surface p-5 shadow-card motion-safe:transition-all motion-safe:duration-300 motion-safe:hover:scale-[1.01]">
          <div className="relative flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-text-secondary">
              {tCopy('COPY.NOTICES_KPI_TOTAL')}
            </span>
            <div className="p-2.5 rounded-xl border shrink-0 motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:scale-110 bg-primary-subtle border-border text-primary-text">
              <Bell size={18} strokeWidth={2.3} aria-hidden="true" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-black tracking-tight text-primary-text">{stats.total}</p>
          <div className="mt-2.5 flex items-center gap-1.5 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold rounded-full px-2.5 py-0.5 border text-primary-text bg-primary-subtle border-border">
              <span className="w-1.5 h-1.5 rounded-full bg-primary" aria-hidden="true" />
              {tCopy('COPY.NOTICES_KPI_MATCHING', { count: matchedCount })}
            </span>
          </div>
        </div>

        {/* 2. Active Broadcasts */}
        <div className="group relative overflow-hidden rounded-2xl border border-border bg-surface p-5 shadow-card motion-safe:transition-all motion-safe:duration-300 motion-safe:hover:scale-[1.01]">
          <div className="relative flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-success-text">
              {tCopy('COPY.NOTICES_KPI_ACTIVE')}
            </span>
            <div className="p-2.5 rounded-xl border shrink-0 motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:scale-110 bg-success-bg border-border text-success-text">
              <CheckCircle2 size={18} strokeWidth={2.3} aria-hidden="true" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-black tracking-tight text-success-text">{stats.active}</p>
          <div className="mt-2.5 flex items-center gap-1.5 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold rounded-full px-2.5 py-0.5 border text-success-text bg-success-bg border-border">
              <span className="w-1.5 h-1.5 rounded-full bg-success motion-safe:animate-pulse" aria-hidden="true" />
              {tCopy('COPY.NOTICES_KPI_ACTIVE_SUB')}
            </span>
          </div>
        </div>

        {/* 3. Expired Notices */}
        <div className="group relative overflow-hidden rounded-2xl border border-border bg-surface p-5 shadow-card motion-safe:transition-all motion-safe:duration-300 motion-safe:hover:scale-[1.01]">
          <div className="relative flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-warning-text">
              {tCopy('COPY.NOTICES_KPI_EXPIRED')}
            </span>
            <div className="p-2.5 rounded-xl border shrink-0 motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:scale-110 bg-warning-bg border-border text-warning-text">
              <Clock size={18} strokeWidth={2.3} aria-hidden="true" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-black tracking-tight text-warning-text">{stats.expired}</p>
          <div className="mt-2.5 flex items-center gap-1.5 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold rounded-full px-2.5 py-0.5 border text-warning-text bg-warning-bg border-border">
              <span className="w-1.5 h-1.5 rounded-full bg-warning" aria-hidden="true" />
              {tCopy('COPY.NOTICES_KPI_EXPIRED_SUB')}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
