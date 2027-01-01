'use client';
// RESPONSIBILITY: Professional Cyber-Luxury Modal Popup displaying 12-resource quota breakdown.
// Fixed header, scrollable body (all 12 resources), and fixed footer ensure first-to-last content visibility.

import React, { useEffect } from 'react';
import {
  X,
  Building2,
  Users,
  HardDrive,
  MessageSquare,
  Mail,
  Zap,
  Download,
  Database,
  ShieldCheck,
  AlertTriangle,
  ArrowUpRight,
  Gauge,
  CheckCircle2,
  AlertOctagon,
} from 'lucide-react';
import Link from 'next/link';
import type { LibraryUsageRecord } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/types/SuperadminUsageOverviewTypes';
import { calculateUsagePercent, getQuotaColorClasses } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/utils/SuperadminUsageOverviewFormatters';
import { OVERAGE_POLICIES } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/constants/SuperadminUsageOverviewConstants';
import { SUPERADMIN_USAGE_OVERVIEW_ROUTES } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/config/superadmin_usage_overview.url_config';
import { ModalPortal } from '@/components/ui/ModalPortal';

interface SuperadminUsageOverviewDetailDrawerProps {
  library: LibraryUsageRecord | null;
  isOpen: boolean;
  onClose: () => void;
}

export function SuperadminUsageOverviewDetailDrawer({
  library,
  isOpen,
  onClose,
}: SuperadminUsageOverviewDetailDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !library) return null;

  const policy = OVERAGE_POLICIES[library.overagePolicy] ?? OVERAGE_POLICIES.HARD_STOP;

  const resources = [
    { num: '01', title: 'Branch Usage', cur: library.branchUsage.current, max: library.branchUsage.limit, unit: 'branches', icon: Building2, status: library.branchUsage.status, extra: library.branchUsage.details },
    { num: '02', title: 'Admin Accounts', cur: library.adminUsage.current, max: library.adminUsage.limit, unit: 'admins', icon: ShieldCheck, status: library.adminUsage.status, extra: library.adminUsage.details },
    { num: '03', title: 'Staff Accounts', cur: library.staffUsage.current, max: library.staffUsage.limit, unit: 'staff', icon: Users, status: library.staffUsage.status, extra: library.staffUsage.details },
    { num: '04', title: 'Members', cur: library.memberUsage.current, max: library.memberUsage.limit, unit: 'members', icon: Users, status: library.memberUsage.status, extra: library.memberUsage.details },
    { num: '05', title: 'Seats (Enforced)', cur: library.seatUsage?.current ?? 0, max: library.seatUsage?.limit ?? 0, unit: 'seats', icon: Database, status: library.seatUsage?.status ?? 'NORMAL', extra: library.seatUsage?.details ?? 'Live count • Hard-stop enforced' },
    { num: '06', title: 'Lockers (Enforced)', cur: library.lockerUsage?.current ?? 0, max: library.lockerUsage?.limit ?? 0, unit: 'lockers', icon: Database, status: library.lockerUsage?.status ?? 'NORMAL', extra: library.lockerUsage?.details ?? 'Live count • Hard-stop enforced' },
    { num: '07', title: 'Cloud Storage Quota', cur: library.storageUsage.current, max: library.storageUsage.limit, unit: 'GB', icon: HardDrive, status: library.storageUsage.status, extra: library.storageUsage.details ?? 'Live disk usage • Hard-stop enforced' },
    { num: '08', title: 'SMS Credits Quota', cur: library.smsUsage.current, max: library.smsUsage.limit, unit: 'credits', icon: MessageSquare, status: library.smsUsage.status, extra: library.smsUsage.details ?? 'Plan quota only — not metered yet' },
    { num: '09', title: 'WhatsApp Credits Quota', cur: library.whatsappUsage.current, max: library.whatsappUsage.limit, unit: 'messages', icon: MessageSquare, status: library.whatsappUsage.status, extra: library.whatsappUsage.details ?? 'Plan quota only — not metered yet' },
    { num: '10', title: 'File Uploads', cur: library.fileUploadUsage.fileCount, max: library.fileUploadUsage.fileCountLimit, unit: 'files', icon: HardDrive, status: library.fileUploadUsage.status, extra: library.fileUploadUsage.details ?? 'Plan quota only — not metered yet' },
    { num: '11', title: 'Email Sending', cur: library.emailUsage.sentCount, max: library.emailUsage.monthlyLimit, unit: 'emails/mo', icon: Mail, status: library.emailUsage.status, extra: library.emailUsage.details ?? 'Plan quota only — not metered yet' },
    { num: '12', title: 'Audit Events (30d)', cur: library.apiUsage?.monthlyCalls ?? 0, max: library.apiUsage?.monthlyLimit ?? 0, unit: 'events/30d', icon: Zap, status: library.apiUsage?.status ?? 'NORMAL', extra: library.apiUsage?.details ?? 'HTTP ingress not metered yet' },
    { num: '13', title: 'Data Exports', cur: library.exportUsage.monthlyExportsCount, max: library.exportUsage.monthlyExportsLimit, unit: 'exports/mo', icon: Download, status: library.exportUsage.status, extra: library.exportUsage.details ?? 'Plan quota only — not metered yet' },
    { num: '14', title: 'Automated Backups', cur: library.backupUsage.backupSizeGb, max: library.backupUsage.backupSizeLimitGb, unit: 'GB', icon: Database, status: library.backupUsage.status, extra: library.backupUsage.details ?? 'Platform-level backups (Data Recovery module)' },
  ];

  return (
    <ModalPortal><div
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-5 bg-overlay-backdrop backdrop-blur-md motion-safe:animate-in fade-in motion-safe:duration-200"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="usage-detail-modal-title"
    >
      <div
        className="relative w-full max-w-2xl max-h-[90vh] flex flex-col rounded-3xl border border-border bg-overlay text-text-primary shadow-dialog overflow-hidden motion-safe:animate-in zoom-in-95 motion-safe:duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ── Fixed Modal Header (First Content - Always Visible) ── */}
        <div className="shrink-0 p-5 sm:p-6 border-b border-border bg-surface flex items-center justify-between gap-3 shadow-md z-10">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-info-bg border border-info text-info-text flex items-center justify-center shadow-sm shrink-0">
              <Gauge size={22} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 id="usage-detail-modal-title" className="text-base sm:text-lg font-black text-text-primary tracking-tight truncate">
                  {library.name}
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-info-bg text-info-text border border-info shrink-0">
                  {library.planName}
                </span>
              </div>
              <p className="text-xs text-text-secondary mt-0.5 font-medium truncate">
                Live Quota & Allocation Breakdown • ID: <span className="font-mono text-text-primary">{library.id}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer shrink-0"
            aria-label="Close quota inspection modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* ── Scrollable Body Content (All 12 Resources + Overage Status) ── */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6 space-y-5 scrollbar-thin">
          {/* Active Overage Policy & Hard-Stop Box */}
          <div className="rounded-2xl border border-border bg-surface p-4 space-y-2.5 shadow-sm">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-xs font-bold text-text-primary flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-success-text" /> Active Overage Policy
              </span>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border shadow-xs ${policy.badgeClass}`}>
                {policy.label}
              </span>
            </div>
            <p className="text-xs text-text-secondary leading-relaxed">{policy.description}</p>
            
            {library.pendingRequestNote && (
              <div className="mt-2.5 p-3 rounded-xl border border-warning bg-warning-bg text-xs text-warning-text flex items-start gap-2.5 shadow-xs">
                <AlertTriangle className="h-4 w-4 text-warning-text shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-warning-text">Pending Add-On Request:</span> {library.pendingRequestNote}
                </div>
              </div>
            )}
          </div>

          {/* Quick 4-Metric Telemetry Highlights */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-3 rounded-xl border border-info bg-info-bg text-center">
              <span className="text-xs uppercase font-bold text-info-text">Branches</span>
              <div className="text-sm sm:text-base font-black text-text-primary mt-0.5">
                {library.branchUsage.current} / {library.branchUsage.limit}
              </div>
            </div>
            <div className="p-3 rounded-xl border border-primary bg-primary-subtle text-center">
              <span className="text-xs uppercase font-bold text-primary-text">Admins & Staff</span>
              <div className="text-sm sm:text-base font-black text-text-primary mt-0.5">
                {library.adminUsage.current + library.staffUsage.current} / {library.adminUsage.limit + library.staffUsage.limit}
              </div>
            </div>
            <div className="p-3 rounded-xl border border-success bg-success-bg text-center">
              <span className="text-xs uppercase font-bold text-success-text">Members</span>
              <div className="text-sm sm:text-base font-black text-text-primary mt-0.5">
                {library.memberUsage.current} / {library.memberUsage.limit}
              </div>
            </div>
            <div className="p-3 rounded-xl border border-primary bg-primary-subtle text-center">
              <span className="text-xs uppercase font-bold text-primary-text">Cloud Storage</span>
              <div className="text-sm sm:text-base font-black text-text-primary mt-0.5">
                {library.storageUsage.current} / {library.storageUsage.limit} GB
              </div>
            </div>
          </div>

          {/* 12 Resources Granular Utilization Breakdown */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-text-secondary uppercase tracking-wider flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-info-text motion-safe:animate-pulse" />
                <span>Live Counts & Plan Allocations</span>
              </h3>
              <span className="text-xs font-mono text-text-secondary">PostgreSQL Live</span>
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              {resources.map((res) => {
                const pct = calculateUsagePercent(res.cur, res.max);
                const colors = getQuotaColorClasses(res.status);
                const Icon = res.icon;

                return (
                  <div
                    key={res.num}
                    className="p-3.5 rounded-2xl border border-border bg-surface space-y-2 hover:border-border-focus motion-safe:transition-colors shadow-xs"
                  >
                    <div className="flex items-center justify-between text-xs flex-wrap gap-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono text-text-secondary font-bold px-1.5 py-0.5 rounded bg-card border border-border">
                          {res.num}
                        </span>
                        <Icon className="h-3.5 w-3.5 text-text-secondary" />
                        <span className="font-bold text-text-primary">{res.title}</span>
                      </div>
                      <div className="flex items-center gap-2 font-mono">
                        <span className={`font-bold ${colors.text}`}>
                          {(res.cur ?? 0).toLocaleString()} / {res.max > 0 ? (res.max ?? 0).toLocaleString() : '∞'} {res.unit}
                        </span>
                        <span className="text-xs text-text-secondary font-semibold">
                          {res.max > 0 && !String(res.extra ?? '').toLowerCase().includes('not metered') ? `(${pct}%)` : '(—)'}
                        </span>
                      </div>
                    </div>

                    <div className="w-full bg-card border border-border h-2 rounded-full overflow-hidden p-0.5">
                      <div
                        role="progressbar"
                        aria-valuenow={Math.max(0, Math.min(100, Math.round(pct)))}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        className={`h-full rounded-full motion-safe:transition-all motion-safe:duration-500 shadow-xs ${colors.bar}`}
                        style={{ width: `${Math.max(0, Math.min(100, Math.round(pct)))}%` }}
                      />
                    </div>

                    {res.extra && (
                      <div className="text-xs text-text-secondary flex items-center justify-between pt-0.5 flex-wrap gap-1">
                        <span>{res.extra}</span>
                        {res.max > 0 && pct >= 100 ? (
                          <span className="text-danger-text font-bold px-2 py-0.5 rounded-full bg-danger-bg border border-danger flex items-center gap-1">
                            <AlertOctagon size={11} aria-hidden="true" /> Hard Limit Hit
                          </span>
                        ) : res.max > 0 && pct >= 80 ? (
                          <span className="text-warning-text font-semibold px-2 py-0.5 rounded-full bg-warning-bg border border-warning flex items-center gap-1">
                            <AlertTriangle size={11} aria-hidden="true" /> High Utilization
                          </span>
                        ) : (
                          <span className="text-success-text font-semibold px-2 py-0.5 rounded-full bg-success-bg border border-success flex items-center gap-1">
                            <CheckCircle2 size={11} aria-hidden="true" /> {res.max > 0 ? 'Normal' : 'Not Limited / Unmetered'}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* ── Fixed Modal Footer (Last Content - Always Visible) ── */}
        <div className="shrink-0 p-4 sm:p-5 border-t border-border bg-surface flex items-center justify-between gap-3 shadow-lg z-10">
          <Link
            href={SUPERADMIN_USAGE_OVERVIEW_ROUTES.subscriptions}
            className="inline-flex items-center gap-1.5 min-h-11 px-4 py-2 text-xs font-bold rounded-xl border border-warning bg-warning-bg text-warning-text hover:bg-surface-hover motion-safe:transition-all shadow-xs cursor-pointer motion-safe:active:scale-95"
          >
            Manage Subscriptions <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-xs font-bold rounded-xl bg-primary-subtle hover:bg-surface-hover border border-primary text-primary-text motion-safe:transition-all cursor-pointer shadow-xs motion-safe:active:scale-95"
          >
            Close
          </button>
        </div>
      </div>
    </div></ModalPortal>
  );
}