'use client';
// RESPONSIBILITY: Display complete security event audit trails, actor credentials, origin network telemetry, and forensic payload in a Cyber-Luxury modal.

import React from 'react';
import { X, ShieldAlert, ShieldCheck, Lock, Key, FileOutput, AlertTriangle, Globe, User, Building2, Terminal } from 'lucide-react';
import type { SecurityReportTableRecord, SecurityEventType, SecuritySeverity } from '@/app/frontend_superadmin/superadmin_analytics/analytics_security_reports/types/SuperadminAnalyticsSecurityReportsTypes';
import { formatSecurityEventLabel } from '@/app/frontend_superadmin/superadmin_analytics/analytics_security_reports/utils/SuperadminAnalyticsSecurityReportsFormatters';

interface Props {
  record: SecurityReportTableRecord | null;
  onClose: () => void;
}

function getEventIcon(type: SecurityEventType) {
  switch (type) {
    case 'LOGIN_SUCCESS':
      return <ShieldCheck size={22} className="text-success-text" />;
    case 'LOGIN_FAILED':
      return <ShieldAlert size={22} className="text-warning-text" />;
    case 'ACCOUNT_LOCKED':
      return <Lock size={22} className="text-danger-text" />;
    case 'PERMISSION_CHANGED':
      return <Key size={22} className="text-purple-text" />;
    case 'DATA_EXPORTED':
      return <FileOutput size={22} className="text-info-text" />;
    case 'SUSPICIOUS_ACTIVITY':
      return <AlertTriangle size={22} className="text-danger-text motion-safe:animate-pulse" />;
    default:
      return <ShieldAlert size={22} className="text-text-secondary" />;
  }
}

function getSeverityBadge(severity: SecuritySeverity) {
  switch (severity) {
    case 'CRITICAL':
      return 'bg-danger-bg text-danger-text border-border shadow-card';
    case 'HIGH':
      return 'bg-warning-bg text-warning-text border-border shadow-card';
    case 'MEDIUM':
      return 'bg-primary-subtle text-primary-text border-border shadow-card';
    case 'LOW':
    default:
      return 'bg-input text-text-secondary border-border';
  }
}

export function SuperadminAnalyticsSecurityReportsDetailModal({ record, onClose }: Props) {
  if (!record) return null;

  const maskedEmail = record.adminEmail
    ? record.adminEmail.replace(/^(.{2})(.*)(?=@)/, '$1***')
    : '—';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="security-detail-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl p-6 sm:p-7 rounded-3xl border border-border bg-card text-text-primary shadow-dialog space-y-5 motion-safe:animate-in motion-safe:fade-in-50 motion-safe:zoom-in-95 max-h-[90vh] overflow-y-auto scrollbar-thin"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ── Modal Header ── */}
        <div className="flex items-center justify-between border-b border-border pb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-input border border-border flex items-center justify-center shadow-card shrink-0">
              {getEventIcon(record.eventType)}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="security-detail-modal-title" className="text-base sm:text-lg font-black text-text-primary tracking-tight">
                  {formatSecurityEventLabel(record.eventType)}
                </h2>
                <span className={`px-2 py-0.5 rounded-full text-xs font-bold border uppercase tracking-wider ${getSeverityBadge(record.severity)}`}>
                  {record.severity}
                </span>
              </div>
              <p className="text-xs text-text-secondary font-mono mt-0.5">
                Timestamp: {record.timestamp || '—'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer motion-safe:transition-colors"
            aria-label="Close security event details"
          >
            <X size={18} />
          </button>
        </div>

        {/* ── 2-Column Info Grid: Target Entity & Network Origin ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          {/* Target Organization */}
          <div className="p-4 rounded-2xl bg-input border border-border space-y-2">
            <div className="flex items-center gap-1.5 text-primary-text text-xs font-bold uppercase tracking-wider">
              <Building2 size={13} />
              <span>Target Organization</span>
            </div>
            <div className="space-y-1.5 pt-1">
              <div>
                <span className="text-text-secondary block text-xs">Library Unit</span>
                <span className="font-bold text-text-primary text-xs">{record.libraryName || '—'}</span>
                <span className="font-mono text-danger-text text-xs ml-1.5">({record.libraryCode || '—'})</span>
              </div>
              <div>
                <span className="text-text-secondary block text-xs">Branch Campus</span>
                <span className="text-text-primary font-medium">{record.branchName || '—'}</span>
              </div>
              <div>
                <span className="text-text-secondary block text-xs">Tier Plan & Status</span>
                <span className="text-info-text font-medium">{record.plan || '—'}</span>
                <span className="text-text-secondary mx-1">•</span>
                <span className="text-success-text font-semibold">{record.status || '—'}</span>
              </div>
            </div>
          </div>

          {/* Actor & Network Origin */}
          <div className="p-4 rounded-2xl bg-input border border-border space-y-2">
            <div className="flex items-center gap-1.5 text-info-text text-xs font-bold uppercase tracking-wider">
              <User size={13} />
              <span>User & Network Telemetry</span>
            </div>
            <div className="space-y-1.5 pt-1">
              <div>
                <span className="text-text-secondary block text-xs">Account Actor</span>
                <span className="font-bold text-text-primary text-xs">{record.adminName || '—'}</span>
                <p className="text-xs font-mono text-text-secondary">{maskedEmail}</p>
              </div>
              <div>
                <span className="text-text-secondary block text-xs">Origin IP Address</span>
                <span className="font-mono text-xs font-bold text-danger-text px-2 py-0.5 rounded bg-danger-bg border border-border inline-block mt-0.5">
                  {record.ipAddress || '—'}
                </span>
              </div>
              <div className="flex items-center gap-1.5 pt-0.5">
                <Globe size={11} className="text-text-secondary" />
                <span className="text-text-primary text-xs font-medium">{record.location || '—'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* ── Diagnostic Audit Payload Box ── */}
        <div className="p-4 rounded-2xl bg-input border border-border space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
              <Terminal size={13} className="text-warning-text" />
              <span>Forensic Audit Payload & Details</span>
            </span>
            <span className="font-mono text-xs text-text-secondary uppercase">{record.eventType}</span>
          </div>
          <p className="p-3 rounded-xl bg-card border border-border font-mono text-xs text-text-primary leading-relaxed break-words">
            {record.details || '—'}
          </p>
        </div>

        {/* ── Footer Actions ── */}
        <div className="flex items-center justify-end pt-2 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl text-xs font-bold bg-primary hover:bg-primary-hover text-on-primary motion-safe:transition-all cursor-pointer shadow-card motion-safe:active:scale-95"
          >
            Close Event Details
          </button>
        </div>
      </div>
    </div>
  );
}
