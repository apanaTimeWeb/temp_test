// components/SuperadminIntegrationsOverviewApiKeyCard.tsx
// RESPONSIBILITY: Display single API key details, status badge, IP allowlist, and rotate/revoke actions.
// DATA FLOW: ApiKeyItem -> SuperadminIntegrationsOverviewApiKeyCard -> rotate/revoke callbacks.
'use client';

import { CheckCircle2, Copy, Key, Lock, RotateCcw, Trash2 } from 'lucide-react';
import React from 'react';
import type { ApiKeyItem } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/types/superadmin_integrations_overview.types';

interface SuperadminIntegrationsOverviewApiKeyCardProps {
  apiKeyItem: ApiKeyItem;
  onRotateKey: (id: string) => void;
  onRevokeKey: (id: string) => void;
  onConfirmRevoke: (message: string) => Promise<boolean>;
  copiedId: string | null;
  onCopy: (text: string, id: string) => void;
}

export const SuperadminIntegrationsOverviewApiKeyCard: React.FC<
  SuperadminIntegrationsOverviewApiKeyCardProps
> = ({
  apiKeyItem,
  onRotateKey,
  onRevokeKey,
  onConfirmRevoke,
  copiedId,
  onCopy,
}) => {
  const handleRevokeClick = async () => {
    const ok = await onConfirmRevoke(
      `Are you sure you want to permanently revoke API Key "${apiKeyItem.name}" (${apiKeyItem.prefix})? Any active daemons or clients using this key will immediately receive HTTP 401 Unauthorized.`
    );
    if (ok) {
      onRevokeKey(apiKeyItem.id);
    }
  };

  const handleRotateClick = async () => {
    const ok = await onConfirmRevoke(
      `Rotate secret for API Key "${apiKeyItem.name}"? The existing secret key will immediately be invalidated and a replacement secret will be generated.`
    );
    if (ok) {
      onRotateKey(apiKeyItem.id);
    }
  };

  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4 text-xs">
      <div className="space-y-1.5 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-semibold text-text-primary text-xs">{apiKeyItem.name}</span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold flex items-center gap-1 border border-border ${
              apiKeyItem.status === 'active'
                ? 'bg-success-bg text-success-text'
                : 'bg-danger-bg text-danger-text'
            }`}
          >
            {apiKeyItem.status === 'active' ? (
              <>
                <CheckCircle2 size={10} /> Active
              </>
            ) : (
              'Revoked'
            )}
          </span>
          <span className="text-xs text-text-secondary">Scope: {apiKeyItem.roleScope}</span>
          <span className="text-xs text-text-secondary font-mono">
            Limit: {apiKeyItem.rateLimitRpm} RPM
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono text-purple-text">
          <Key size={12} className="text-text-secondary shrink-0" />
          <span className="font-semibold">{apiKeyItem.maskedKey}</span>
          <button
            type="button"
            onClick={() => onCopy(apiKeyItem.maskedKey, apiKeyItem.id)}
            aria-label="Copy key prefix"
            className="text-text-secondary hover:text-text-primary cursor-pointer motion-safe:transition-colors p-0.5"
            title="Copy Key Prefix"
          >
            <Copy size={11} />
          </button>
          {copiedId === apiKeyItem.id && (
            <span className="text-success-text font-sans text-xs font-semibold">Copied!</span>
          )}
        </div>

        <div className="flex items-center gap-2 text-xs text-text-secondary pt-0.5 flex-wrap">
          <span>Last used: {apiKeyItem.lastUsedAt}</span>
          <span>•</span>
          <div className="flex items-center gap-1 flex-wrap">
            <Lock size={10} className="text-info-text" />
            <span>IP Allowlist:</span>
            {apiKeyItem.ipAllowlist.length === 0 ? (
              <span className="font-mono text-warning-text">0.0.0.0/0 (Open)</span>
            ) : (
              apiKeyItem.ipAllowlist.map((ip) => (
                <span
                  key={ip}
                  className="rounded bg-card border border-border px-1.5 py-0.5 font-mono text-text-primary"
                >
                  {ip}
                </span>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0 pt-2 lg:pt-0">
        <button
          type="button"
          onClick={handleRotateClick}
          className="inline-flex items-center gap-1 rounded-xl border border-border bg-card px-2.5 py-1 text-xs font-medium text-text-primary hover:bg-surface-hover cursor-pointer motion-safe:transition-colors shadow-card"
        >
          <RotateCcw size={11} /> Rotate Secret
        </button>
        <button
          type="button"
          onClick={handleRevokeClick}
          className="inline-flex items-center gap-1 rounded-xl border border-border bg-danger-bg text-danger-text px-2.5 py-1 text-xs font-medium hover:opacity-90 cursor-pointer motion-safe:transition-opacity shadow-card"
        >
          <Trash2 size={11} /> Revoke
        </button>
      </div>
    </div>
  );
};
