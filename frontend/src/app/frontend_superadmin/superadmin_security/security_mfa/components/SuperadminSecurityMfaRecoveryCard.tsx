// RESPONSIBILITY: Extracted Emergency Break-Glass Recovery Codes section to keep PolicyPanels <=300 lines.
// FLOW: SuperadminSecurityMfaPolicyPanels -> SuperadminSecurityMfaRecoveryCard

'use client';

import { Lock, RefreshCw } from 'lucide-react';

interface RecoveryCardProps {
  codeCount: number;
  regeneratingCodes: boolean;
  onGenerateRecoveryCodes: () => void;
  onViewCodes: () => void;
}

export default function SuperadminSecurityMfaRecoveryCard({
  codeCount,
  regeneratingCodes,
  onGenerateRecoveryCodes,
  onViewCodes,
}: RecoveryCardProps) {
  return (
    <div className="p-4 sm:p-5 border border-warning-border bg-surface rounded-2xl shadow-card">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-warning-border bg-warning-bg text-warning-text">
            <Lock size={16} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-text-primary">
              Emergency Break-Glass Recovery Codes
            </h3>
            <p className="text-xs text-text-secondary mt-0.5">
              Generate 10 cryptographically hashed, single-use recovery codes persisted in PostgreSQL for emergency restoration.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={regeneratingCodes}
            onClick={onGenerateRecoveryCodes}
            className="inline-flex items-center gap-1.5 rounded-xl border border-warning-border bg-warning-bg px-3 py-1.5 text-xs font-semibold text-warning-text hover:opacity-90 motion-safe:active:scale-95 motion-safe:transition-all cursor-pointer disabled:opacity-50"
            data-testid="superadmin-mfa-generate-codes-button"
          >
            <RefreshCw size={12} className={regeneratingCodes ? 'motion-safe:animate-spin' : ''} aria-hidden="true" />
            <span>{regeneratingCodes ? 'Regenerating...' : 'Regenerate 10 Codes'}</span>
          </button>
          <button
            type="button"
            onClick={onViewCodes}
            className="inline-flex items-center rounded-xl border border-border bg-card hover:bg-surface-hover px-3 py-1.5 text-xs font-semibold text-text-primary motion-safe:active:scale-95 motion-safe:transition-all cursor-pointer"
            data-testid="superadmin-mfa-view-codes-button"
          >
            <span>View Codes ({codeCount})</span>
          </button>
        </div>
      </div>
    </div>
  );
}
