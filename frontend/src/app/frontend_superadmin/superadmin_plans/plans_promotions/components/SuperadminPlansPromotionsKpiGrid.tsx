'use client';

import React from 'react';
import { Tag, TrendingUp, Percent, Clock } from 'lucide-react';

interface KpiGridProps {
  activeCount: number;
  totalUses: number;
  totalMaxUses: number;
  expiredCount: number;
}

export default function SuperadminPlansPromotionsKpiGrid({
  activeCount,
  totalUses,
  totalMaxUses,
  expiredCount,
}: KpiGridProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {/* Active Codes */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-success-text">Active Promo Codes</span>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-success-bg text-success-text">
            <Tag className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-3 text-2xl sm:text-3xl font-black text-text-primary">{activeCount}</div>
        <div className="mt-3 flex items-center justify-between">
          <span className="inline-flex items-center gap-1 rounded-md bg-success-bg px-2 py-0.5 text-xs font-medium text-success-text border border-border">
            Live Discounts
          </span>
          <span className="text-xs text-text-secondary">Redeemable</span>
        </div>
        <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-surface">
          <div className="h-full sa-w-85 bg-success" />
        </div>
      </div>

      {/* Total Redemptions */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-primary-text">Total Redemptions</span>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-primary-subtle text-primary-text">
            <TrendingUp className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-3 text-2xl sm:text-3xl font-black text-text-primary">{totalUses.toLocaleString()}</div>
        <div className="mt-3 flex items-center justify-between">
          <span className="inline-flex items-center gap-1 rounded-md bg-primary-subtle px-2 py-0.5 text-xs font-medium text-primary-text border border-border">
            Times Used
          </span>
          <span className="text-xs text-text-secondary">All Campaigns</span>
        </div>
        <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-surface">
          <div className="h-full sa-w-60 bg-primary" />
        </div>
      </div>

      {/* Max Capacity */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-info-text">Campaign Capacity</span>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-info-bg text-info-text">
            <Percent className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-3 text-2xl sm:text-3xl font-black text-text-primary">{totalMaxUses.toLocaleString()}</div>
        <div className="mt-3 flex items-center justify-between">
          <span className="inline-flex items-center gap-1 rounded-md bg-info-bg px-2 py-0.5 text-xs font-medium text-info-text border border-border">
            Max Limit
          </span>
          <span className="text-xs text-text-secondary">Overall Quota</span>
        </div>
        <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-surface">
          <div className="h-full sa-w-75 bg-primary" />
        </div>
      </div>

      {/* Expired / Lapsed */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-danger-text">Expired Campaigns</span>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-danger-bg text-danger-text">
            <Clock className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-3 text-2xl sm:text-3xl font-black text-text-primary">{expiredCount}</div>
        <div className="mt-3 flex items-center justify-between">
          <span className="inline-flex items-center gap-1 rounded-md bg-danger-bg px-2 py-0.5 text-xs font-medium text-danger-text border border-border">
            Archived
          </span>
          <span className="text-xs text-text-secondary">Past Validity</span>
        </div>
        <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-surface">
          <div className="h-full sa-w-30 bg-danger" />
        </div>
      </div>
    </div>
  );
}
