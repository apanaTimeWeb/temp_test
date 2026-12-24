'use client';

// RESPONSIBILITY: Render the domain header shell for the Superadmin Usage & Limit Monitoring domain.
// FLOW: Domain route -> superadmin_usage/layout.tsx -> usage_overview sub-module view.

import type { ReactNode } from 'react';
import { Gauge, ShieldCheck } from 'lucide-react';

export default function SuperadminUsageLayout({ children }: { children: ReactNode }) {
  return (
    <div className="w-full max-w-full min-w-0 space-y-6">
      <div className="relative rounded-2xl border border-border bg-card backdrop-blur-xl p-4 sm:p-5 shadow-card">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-info shadow-card text-on-info">
              <Gauge className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-text-primary tracking-tight flex flex-wrap items-center gap-2">
                Usage & Limit Monitoring
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-info-bg text-info-text border border-info-border inline-flex items-center gap-1">
                  <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                  Live Counts vs Plan Limits
                </span>
              </h1>
              <p className="text-xs text-text-secondary mt-0.5">
                Live PostgreSQL usage for enforced quotas (Members, Staff, Seats, Lockers, Branches) alongside plan-allocated limits
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="w-full max-w-full min-w-0">{children}</div>
    </div>
  );
}
