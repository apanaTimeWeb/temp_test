'use client';
// RESPONSIBILITY: Display empty state presentation when no billing reports records are found.

import React from 'react';
import { Receipt, RotateCcw } from 'lucide-react';

interface Props {
  onReset?: () => void;
  message?: string;
}

export function SuperadminAnalyticsBillingReportsEmptyState({ onReset, message }: Props) {
  return (
    <div
      className="flex flex-col items-center justify-center p-8 sm:p-12 text-center rounded-2xl border border-dashed border-border bg-card shadow-card"
      role="status"
      aria-label="No billing records found"
    >
      <div className="w-14 h-14 rounded-2xl bg-primary-subtle border border-border text-primary-text flex items-center justify-center mb-4 shadow-card">
        <Receipt size={26} aria-hidden="true" />
      </div>
      <h3 className="text-base sm:text-lg font-bold text-text-primary tracking-tight">
        No Matching Billing Invoices
      </h3>
      <p className="mt-1 text-xs sm:text-sm text-text-secondary max-w-md">
        {message ?? 'Try adjusting your date range, payment status, or plan filters to view financial transactions.'}
      </p>
      {onReset && (
        <button
          type="button"
          onClick={onReset}
          className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-primary hover:bg-primary-hover text-on-primary motion-safe:transition-all cursor-pointer shadow-card motion-safe:active:scale-95"
        >
          <RotateCcw size={14} aria-hidden="true" />
          <span>Reset Filter Controls</span>
        </button>
      )}
    </div>
  );
}
