'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowUpRight, ScrollText, ShieldCheck } from 'lucide-react';
import { SUPERADMIN_SYSTEM_AUDIT_LOGS_ROUTES } from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/config/superadmin_audit_logs.url_config';

interface SuperadminAuditLogsOverviewHeroHeaderProps {
  t: (key: string, values?: Record<string, string | number>) => string;
}

export default function SuperadminAuditLogsOverviewHeroHeader({
  t,
}: SuperadminAuditLogsOverviewHeroHeaderProps) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-primary-border bg-primary-subtle text-primary-text shadow-inner">
              <ScrollText size={24} aria-hidden="true" />
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">
              {t('COPY.SYSTEM_AUDIT_LOGS_SAMPLE')}
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-success-border bg-success-bg px-3 py-1 text-xs font-semibold text-success-text">
              <span className="h-1.5 w-1.5 rounded-full bg-success-text motion-safe:animate-pulse" />
              HMAC SHA-256 Tamper-Proof Active
            </span>
          </div>
          <p className="text-xs sm:text-sm text-text-secondary max-w-2xl leading-relaxed">
            Append-only immutable system ledger tracking administrative operations, tenant data lifecycle changes, and critical security events with cryptographic verification.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href={SUPERADMIN_SYSTEM_AUDIT_LOGS_ROUTES.SUPERADMIN_AUDIT_LOGS_OVERVIEW_URLS.SECURITY_OVERVIEW}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-primary-border bg-primary-subtle text-primary-text hover:bg-surface-hover text-xs font-semibold shadow-xs motion-safe:transition-all cursor-pointer motion-safe:active:scale-[0.98]"
          >
            <ShieldCheck size={14} aria-hidden="true" />
            <span>Security Center</span>
            <ArrowUpRight size={13} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
