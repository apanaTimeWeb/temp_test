'use client';
// RESPONSIBILITY: Display placeholder when security audit logs or events have 0 matches.

import React from 'react';
import { ShieldCheck } from 'lucide-react';

export function SuperadminAnalyticsSecurityReportsEmptyState() {
  return (
    <div
      className="p-8 sm:p-12 text-center rounded-2xl border border-dashed border-border bg-card space-y-3 shadow-card"
      data-testid="security-reports-empty-state"
    >
      <div className="w-14 h-14 mx-auto rounded-2xl bg-success-bg text-success-text flex items-center justify-center border border-border shadow-card">
        <ShieldCheck size={26} />
      </div>
      <h3 className="text-base font-bold text-text-primary tracking-tight">No Security Events Found</h3>
      <p className="text-xs text-text-secondary max-w-sm mx-auto">
        No login attempts, lockout incidents, or threat anomalies match the selected query criteria.
        Try adjusting your search keywords or filter criteria.
      </p>
    </div>
  );
}
