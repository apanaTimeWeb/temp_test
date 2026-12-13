// components/SuperadminIntegrationsOverviewEntitlementsPanel.tsx
// RESPONSIBILITY: Matrix allowing SuperAdmin to enable or disable integrations per plan tier with tactile server-health style mini toggle switches.
// DATA FLOW: PlanEntitlements array -> SuperadminIntegrationsOverviewEntitlementsPanel -> onToggle.
'use client';

import {
  CreditCard,
  HardDrive,
  KeyRound,
  MessageSquare,
  QrCode,
  Radio,
  ShieldCheck,
} from 'lucide-react';
import React from 'react';
import type { PlanEntitlementItem } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/types/superadmin_integrations_overview.types';

interface SuperadminIntegrationsOverviewEntitlementsPanelProps {
  entitlements: PlanEntitlementItem[];
  onToggleEntitlement: (planId: string, providerKey: string, enabled: boolean) => void;
  isUpdating?: boolean;
}

interface ProviderMeta {
  key: string;
  label: string;
  icon: React.ElementType;
}

const PROVIDER_COLUMNS: readonly ProviderMeta[] = [
  { key: 'razorpay', label: 'Razorpay', icon: CreditCard },
  { key: 'stripe', label: 'Stripe', icon: CreditCard },
  { key: 'whatsapp', label: 'WhatsApp', icon: MessageSquare },
  { key: 'msg91', label: 'SMS Gateway', icon: MessageSquare },
  { key: 'smtp', label: 'Custom SMTP', icon: KeyRound },
  { key: 's3', label: 'Cloud S3', icon: HardDrive },
  { key: 'barcode', label: 'Barcode/QR', icon: QrCode },
  { key: 'biometric', label: 'Biometrics', icon: Radio },
] as const;

export const SuperadminIntegrationsOverviewEntitlementsPanel: React.FC<
  SuperadminIntegrationsOverviewEntitlementsPanelProps
> = ({ entitlements, onToggleEntitlement, isUpdating = false }) => {
  const getTierBadgeClass = (tier: string) => {
    switch (tier.toLowerCase()) {
      case 'enterprise':
        return 'border-border bg-warning-bg text-warning-text';
      case 'growth':
      case 'pro':
        return 'border-border bg-purple-bg text-purple-text';
      case 'starter':
        return 'border-border bg-info-bg text-info-text';
      default:
        return 'border-border bg-surface text-text-secondary';
    }
  };

  return (
    <div className="space-y-4" data-testid="superadmin-entitlements-panel">
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-6 space-y-5 shadow-card">
        {/* Panel Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border">
          <div className="flex items-start sm:items-center gap-3">
            <div className="p-2.5 rounded-xl bg-purple-bg text-purple-text border border-border shrink-0">
              <ShieldCheck size={20} strokeWidth={2.2} />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-text-primary flex items-center gap-2">
                Integration Feature Entitlements per Plan Tier
              </h2>
              <p className="text-xs text-text-secondary mt-0.5">
                Define which third-party gateways and hardware capabilities are accessible to each subscription tier.
              </p>
            </div>
          </div>

          {/* Telemetry Status Legend */}
          <div className="flex items-center gap-3 self-start sm:self-auto text-xs font-mono font-semibold tracking-wider uppercase select-none">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-border bg-success-bg text-success-text">
              <span className="h-1.5 w-1.5 rounded-full bg-success motion-safe:animate-pulse" />
              <span>ACTIVE (ON)</span>
            </div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-border bg-surface text-text-secondary">
              <span className="h-1.5 w-1.5 rounded-full bg-text-secondary" />
              <span>DISABLED</span>
            </div>
          </div>
        </div>

        {/* â”€â”€ Fully Responsive Unified Cyber Matrix with Server-Health Tactile Elongated Switches â”€â”€ */}
        <div className="rounded-xl border border-border overflow-hidden bg-surface">
          <div className="w-full overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[760px]">
              <thead className="bg-surface border-b border-border font-semibold text-text-secondary">
                <tr>
                  <th className="px-4 sm:px-5 py-3.5 sticky left-0 bg-card z-10 border-r border-border whitespace-nowrap min-w-[190px]">
                    Subscription Tier
                  </th>
                  {PROVIDER_COLUMNS.map((col) => {
                    const Icon = col.icon;
                    return (
                      <th key={col.key} className="px-3 py-3.5 text-center whitespace-nowrap min-w-[105px]">
                        <div className="flex items-center justify-center gap-1.5">
                          <Icon size={12} className="text-purple-text shrink-0" />
                          <span>{col.label}</span>
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {entitlements.map((plan) => (
                  <tr key={plan.planId} className="hover:bg-surface-hover motion-safe:transition-colors">
                    <td className="px-4 sm:px-5 py-4 sticky left-0 bg-card z-10 border-r border-border whitespace-nowrap">
                      <div className="font-semibold text-text-primary text-xs">{plan.planName}</div>
                      <span className={`inline-block mt-1 text-xs uppercase font-mono px-2 py-0.5 rounded-md border ${getTierBadgeClass(plan.tier)}`}>
                        {plan.tier} Tier
                      </span>
                    </td>
                    {PROVIDER_COLUMNS.map((col) => {
                      const isAllowed = plan.allowedProviders[col.key] ?? false;
                      return (
                        <td key={col.key} className="px-3 py-4 text-center align-middle whitespace-nowrap">
                          <div className="flex flex-col items-center justify-center gap-1">
                            {/* Server & Health Style Elongated Capsule Switch with Circular Knob & Power Icon â» */}
                            <button
                              type="button"
                              role="switch"
                              aria-checked={isAllowed}
                              aria-label={`Toggle ${col.label} for ${plan.planName}`}
                              aria-pressed={isAllowed}
                              onClick={() => onToggleEntitlement(plan.planId, col.key, !isAllowed)}
                              disabled={isUpdating}
                              className={`premium-switch relative flex items-center w-[62px] h-[28px] p-[3px] rounded-full border cursor-pointer box-border motion-safe:transition-all motion-safe:duration-300 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 disabled:cursor-not-allowed ${
                                isAllowed
                                  ? 'is-armed bg-success border-border shadow-card'
                                  : 'bg-surface-hover border-border'
                              }`}
                              title={`Toggle ${col.label} for ${plan.planName}`}
                            >
                              <div
                                className={`pointer-events-none absolute inset-x-2.5 top-1/2 -translate-y-1/2 h-1 rounded-full motion-safe:transition-all motion-safe:duration-300 ${
                                  isAllowed
                                    ? 'bg-card/60'
                                    : 'bg-border'
                                }`}
                              />

                              {/* Tactile Circular White Chrome Knob with Power Icon â» */}
                              <span
                                aria-hidden="true"
                                className={`switch-knob relative z-10 flex items-center justify-center w-[22px] h-[22px] min-w-[22px] min-h-[22px] rounded-full bg-card motion-safe:transition-transform motion-safe:duration-300 ease-out select-none shadow-card ${
                                  isAllowed
                                    ? 'translate-x-[34px] text-success-text'
                                    : 'translate-x-0 text-text-secondary'
                                }`}
                              >
                                <span className="text-xs leading-none select-none font-bold">â»</span>
                              </span>
                            </button>

                            {/* Status Micro-Hint */}
                            <span
                              className={`font-mono text-xs font-extrabold uppercase tracking-wider select-none motion-safe:transition-colors ${
                                isAllowed ? 'text-success-text' : 'text-text-secondary'
                              }`}
                            >
                              {isAllowed ? 'ON' : 'OFF'}
                            </span>
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
