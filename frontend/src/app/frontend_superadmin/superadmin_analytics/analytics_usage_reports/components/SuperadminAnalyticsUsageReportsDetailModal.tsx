'use client';
// RESPONSIBILITY: Display complete telemetry, storage quotas, API volume, and administrator details in a Cyber-Luxury modal.

import React from 'react';
import { X, Gauge, HardDrive, Users, Activity, MessageSquare, ShieldCheck, Mail, Calendar } from 'lucide-react';
import type { UsageReportTableRecord } from '@/app/frontend_superadmin/superadmin_analytics/analytics_usage_reports/types/SuperadminAnalyticsUsageReportsTypes';
import { formatUsageNumber, formatStorageSize } from '@/app/frontend_superadmin/superadmin_analytics/analytics_usage_reports/utils/SuperadminAnalyticsUsageReportsFormatters';

interface Props {
  record: UsageReportTableRecord | null;
  onClose: () => void;
}

export function SuperadminAnalyticsUsageReportsDetailModal({ record, onClose }: Props) {
  if (!record) return null;

  const maskedEmail = record.adminEmail
    ? record.adminEmail.replace(/^(.{2})(.*)(?=@)/, '$1***')
    : '—';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="usage-detail-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl p-6 sm:p-7 rounded-3xl border border-border bg-card text-text-primary shadow-dialog space-y-5 motion-safe:animate-in motion-safe:fade-in-50 motion-safe:zoom-in-95 max-h-[90vh] overflow-y-auto scrollbar-thin"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ── Modal Header ── */}
        <div className="flex items-center justify-between border-b border-border pb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-success-bg border border-border text-success-text flex items-center justify-center shadow-card shrink-0">
              <Gauge size={22} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="usage-detail-modal-title" className="text-base sm:text-lg font-black text-text-primary tracking-tight">
                  {record.libraryName || '—'}
                </h2>
                <span className="font-mono text-xs font-bold text-success-text px-2 py-0.5 rounded-md bg-success-bg border border-border">
                  {record.libraryCode || '—'}
                </span>
              </div>
              <p className="text-xs text-text-secondary mt-0.5">
                {record.branchName || '—'} • <span className="text-text-primary">{record.plan || '—'}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer motion-safe:transition-colors"
            aria-label="Close usage details"
          >
            <X size={18} />
          </button>
        </div>

        {/* ── 4 Telemetry Stat Cards Grid ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          {/* Card 1: Members & Staff */}
          <div className="p-4 rounded-2xl bg-input border border-border space-y-1">
            <div className="flex items-center gap-1.5 text-info-text text-xs font-bold uppercase tracking-wider">
              <Users size={14} />
              <span>Members & Staff</span>
            </div>
            <div className="text-lg sm:text-xl font-bold font-mono text-text-primary pt-1">
              {formatUsageNumber(record.membersCount)}
            </div>
            <p className="text-xs text-text-secondary">
              Active staff: <span className="text-text-primary font-semibold">{record.staffCount}</span>
            </p>
          </div>

          {/* Card 2: Cloud Storage */}
          <div className="p-4 rounded-2xl bg-input border border-border space-y-1">
            <div className="flex items-center gap-1.5 text-purple-text text-xs font-bold uppercase tracking-wider">
              <HardDrive size={14} />
              <span>Storage Ingress</span>
            </div>
            <div className="text-lg sm:text-xl font-bold font-mono text-purple-text pt-1">
              {formatStorageSize(record.storageMb)}
            </div>
            <p className="text-xs text-text-secondary">Database & Blob Storage</p>
          </div>

          {/* Card 3: API Requests */}
          <div className="p-4 rounded-2xl bg-input border border-border space-y-1">
            <div className="flex items-center gap-1.5 text-warning-text text-xs font-bold uppercase tracking-wider">
              <Activity size={14} />
              <span>API Gateway</span>
            </div>
            <div className="text-lg sm:text-xl font-bold font-mono text-warning-text pt-1">
              {formatUsageNumber(record.apiCalls)}
            </div>
            <p className="text-xs text-text-secondary">Monthly HTTP API calls</p>
          </div>

          {/* Card 4: Multi-Channel Messaging */}
          <div className="p-4 rounded-2xl bg-input border border-border space-y-1">
            <div className="flex items-center gap-1.5 text-success-text text-xs font-bold uppercase tracking-wider">
              <MessageSquare size={14} />
              <span>Messaging Volume</span>
            </div>
            <div className="text-lg sm:text-xl font-bold font-mono text-success-text pt-1">
              {formatUsageNumber(record.whatsappCount)} WA
            </div>
            <p className="text-xs text-text-secondary font-mono">
              {formatUsageNumber(record.smsCount)} SMS Dispatches
            </p>
          </div>
        </div>

        {/* ── Detailed Account & Administrator Meta ── */}
        <div className="p-4 rounded-2xl bg-input border border-border space-y-2.5 text-xs">
          <h3 className="text-xs font-bold uppercase tracking-wider text-primary-text flex items-center gap-1.5">
            <ShieldCheck size={13} />
            <span>Account Ownership & System Parameters</span>
          </h3>
          <div className="space-y-2">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1 py-1 border-b border-border">
              <span className="text-text-secondary flex items-center gap-1.5">
                <Mail size={12} />
                <span>Admin Account:</span>
              </span>
              <span className="font-medium text-text-primary">{record.adminName || '—'} ({maskedEmail})</span>
            </div>
            <div className="flex justify-between items-center py-1 border-b border-border">
              <span className="text-text-secondary">Subscription Tier:</span>
              <span className="font-semibold text-info-text">{record.plan || '—'}</span>
            </div>
            <div className="flex justify-between items-center py-1 border-b border-border">
              <span className="text-text-secondary">Operating Status:</span>
              <span className={`px-2 py-0.5 rounded-full text-xs font-bold border ${
                record.status === 'ACTIVE'
                  ? 'bg-success-bg text-success-text border-border'
                  : 'bg-danger-bg text-danger-text border-border'
              }`}>
                {record.status}
              </span>
            </div>
            <div className="flex justify-between items-center py-1 border-b border-border">
              <span className="text-text-secondary">Payment Standing:</span>
              <span className={`font-semibold ${
                record.paymentStatus === 'PAID' ? 'text-success-text' : 'text-danger-text'
              }`}>
                {record.paymentStatus}
              </span>
            </div>
            <div className="flex justify-between items-center py-1">
              <span className="text-text-secondary flex items-center gap-1.5">
                <Calendar size={12} />
                <span>Last Telemetry Sync:</span>
              </span>
              <span className="font-mono text-text-primary">{record.lastActiveDate || '—'}</span>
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
            Close Details
          </button>
        </div>
      </div>
    </div>
  );
}
