// components/SuperadminIntegrationsOverviewGatewayCard.tsx
// RESPONSIBILITY: Render a single provider card with status, toggle, ping test, and config trigger.
// DATA FLOW: GatewayItem -> SuperadminIntegrationsOverviewGatewayCard -> mutation triggers.
'use client';

import {
  Activity,
  CheckCircle2,
  Clock,
  CreditCard,
  HardDrive,
  KeyRound,
  Loader2,
  MessageSquare,
  QrCode,
  Radio,
  Settings,
} from 'lucide-react';
import React from 'react';
import type { IntegrationGatewayItem } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/types/superadmin_integrations_overview.types';

interface SuperadminIntegrationsOverviewGatewayCardProps {
  gateway: IntegrationGatewayItem;
  onConfigure: (gw: IntegrationGatewayItem) => void;
  onToggle: (id: string, currentEnabled: boolean) => void;
  onTestPing: (id: string) => void;
  isToggling?: boolean;
  isPinging?: boolean;
}

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  payment: CreditCard,
  messaging: MessageSquare,
  email: KeyRound,
  storage: HardDrive,
  hardware: QrCode,
  biometric: Radio,
};

export const SuperadminIntegrationsOverviewGatewayCard: React.FC<
  SuperadminIntegrationsOverviewGatewayCardProps
> = ({ gateway, onConfigure, onToggle, onTestPing, isToggling = false, isPinging = false }) => {
  const IconComponent = CATEGORY_ICONS[gateway.category] || Activity;

  return (
    <div
      className="group relative flex flex-col justify-between rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:transition-all hover:border-border-focus"
      data-testid={`gateway-card-${gateway.id}`}
    >
      <div className="space-y-3.5">
        {/* Header: Icon, Name, Category, Environment */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-bg text-purple-text border border-border">
              <IconComponent size={20} strokeWidth={2} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-text-primary leading-snug tracking-tight">
                {gateway.name}
              </h3>
              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-text-secondary">
                <span className="font-semibold uppercase tracking-wider text-xs px-1.5 py-0.5 rounded-md bg-surface text-text-primary border border-border">
                  {gateway.environment}
                </span>
                <span>•</span>
                <span className="capitalize">{gateway.category}</span>
                <span>•</span>
                <span className="flex items-center gap-1 text-xs text-text-secondary">
                  <Clock size={10} /> {gateway.lastPing}
                </span>
              </div>
            </div>
          </div>

          {/* Status Badge */}
          <div className="shrink-0">
            {gateway.status === 'connected' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-success-bg border border-border px-2.5 py-0.5 text-xs font-semibold text-success-text">
                <CheckCircle2 size={12} /> Live
              </span>
            )}
            {gateway.status === 'test_mode' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-warning-bg border border-border px-2.5 py-0.5 text-xs font-semibold text-warning-text">
                Sandbox
              </span>
            )}
            {gateway.status === 'disconnected' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-surface border border-border px-2.5 py-0.5 text-xs font-semibold text-text-secondary">
                Offline
              </span>
            )}
          </div>
        </div>

        {/* Credentials preview summary */}
        <div className="rounded-xl border border-border bg-surface p-3 text-xs font-mono space-y-1">
          {Object.entries(gateway.credentialsMasked).map(([k, val]) => (
            <div key={k} className="flex items-center justify-between text-xs gap-2">
              <span className="text-text-secondary font-sans capitalize">{k}:</span>
              <span className="text-purple-text tracking-wider font-semibold truncate">{val}</span>
            </div>
          ))}
        </div>

        {/* Notes */}
        {gateway.notes && (
          <p className="text-xs text-text-secondary leading-relaxed line-clamp-2">
            {gateway.notes}
          </p>
        )}
      </div>

      {/* Footer Actions */}
      <div className="mt-4 pt-3.5 border-t border-border flex flex-wrap items-center justify-between gap-2">
        {/* Active Toggle Switch */}
        <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-medium text-text-primary">
          <input
            id={`sa-gateway-toggle-${gateway.id}`}
            name={`gatewayEnabled_${gateway.id}`}
            type="checkbox"
            checked={gateway.isEnabled}
            disabled={isToggling}
            onChange={() => onToggle(gateway.id, gateway.isEnabled)}
            className="sr-only peer"
          />
          <div className="relative w-8 h-4 bg-surface-hover border border-border peer-focus:outline-hidden peer-focus:ring-2 peer-focus:ring-focus-ring rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[1px] after:start-[2px] after:bg-card after:border-border after:border after:rounded-full after:h-3 after:w-3 after:motion-safe:transition-all peer-checked:bg-primary" />
          <span className="text-xs text-text-secondary select-none">
            {gateway.isEnabled ? 'Enabled' : 'Disabled'}
          </span>
        </label>

        {/* Action Buttons: Test Ping & Configure */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onTestPing(gateway.id)}
            disabled={isPinging || !gateway.isEnabled}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-text-primary hover:bg-surface-hover cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-colors min-w-20 justify-center shadow-card"
            title="Send test ping request to verify provider connection"
          >
            {isPinging ? <Loader2 size={12} className="motion-safe:animate-spin text-info-text" /> : <Activity size={12} />}
            <span>Ping</span>
          </button>

          <button
            type="button"
            onClick={() => onConfigure(gateway)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary hover:bg-primary-hover px-3 py-1.5 text-xs font-semibold text-on-primary cursor-pointer motion-safe:transition-colors min-w-24 justify-center shadow-card"
          >
            <Settings size={13} />
            <span>Configure</span>
          </button>
        </div>
      </div>
    </div>
  );
};
