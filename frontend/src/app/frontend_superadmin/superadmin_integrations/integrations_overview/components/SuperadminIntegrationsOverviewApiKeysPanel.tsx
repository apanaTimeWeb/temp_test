// components/SuperadminIntegrationsOverviewApiKeysPanel.tsx
// RESPONSIBILITY: Primary container orchestrating API keys list, key generator modal, secret display modal, and rate limit form.
// DATA FLOW: ApiKeys & RateLimits -> SuperadminIntegrationsOverviewApiKeysPanel -> child components.
'use client';

import { Key, Plus } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import type {
  ApiKeyCreatePayload,
  ApiKeyCreatedResult,
  ApiKeyItem,
  RateLimitPolicy,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/types/superadmin_integrations_overview.types';
import { SuperadminIntegrationsOverviewApiKeyCard } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/components/SuperadminIntegrationsOverviewApiKeyCard';
import { SuperadminIntegrationsOverviewApiKeyGenerateModal } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/components/SuperadminIntegrationsOverviewApiKeyGenerateModal';
import { SuperadminIntegrationsOverviewApiKeySecretModal } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/components/SuperadminIntegrationsOverviewApiKeySecretModal';
import { SuperadminIntegrationsOverviewRateLimitForm } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/components/SuperadminIntegrationsOverviewRateLimitForm';

interface SuperadminIntegrationsOverviewApiKeysPanelProps {
  apiKeys: ApiKeyItem[];
  rateLimits?: RateLimitPolicy | null;
  newKeyResult: ApiKeyCreatedResult | null;
  onClearNewKeyResult: () => void;
  onCreateKey: (payload: ApiKeyCreatePayload) => void;
  onRotateKey: (id: string) => void;
  onRevokeKey: (id: string) => void;
  onSaveRateLimits: (payload: RateLimitPolicy) => void;
  onConfirmRevoke: (message: string) => Promise<boolean>;
  isGenerating?: boolean;
  isSavingLimits?: boolean;
}

export const SuperadminIntegrationsOverviewApiKeysPanel: React.FC<
  SuperadminIntegrationsOverviewApiKeysPanelProps
> = ({
  apiKeys,
  rateLimits,
  newKeyResult,
  onClearNewKeyResult,
  onCreateKey,
  onRotateKey,
  onRevokeKey,
  onSaveRateLimits,
  onConfirmRevoke,
  isGenerating = false,
  isSavingLimits = false,
}) => {
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => () => { if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current); }, []);

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-6" data-testid="superadmin-apikeys-panel">
      {/* Section 1: Active API Keys */}
      <div className="rounded-2xl border border-border bg-card p-5 space-y-4 shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
          <div>
            <h2 className="text-sm font-bold text-text-primary flex items-center gap-2">
              <Key size={16} className="text-purple-text" />
              Machine & Platform API Keys
            </h2>
            <p className="text-xs text-text-secondary mt-0.5">
              Keys are securely stored as hashed credentials. Secret keys can be rotated or revoked with immediate effect.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsGenerateModalOpen(true)}
            className="w-full sm:w-auto inline-flex items-center gap-1.5 rounded-xl bg-primary hover:bg-primary-hover px-3.5 py-1.5 text-xs font-semibold text-on-primary cursor-pointer motion-safe:transition-colors min-w-32 justify-center shadow-card"
          >
            <Plus size={14} /> Generate API Key
          </button>
        </div>

        <div className="space-y-3">
          {apiKeys.length === 0 ? (
            <p className="text-xs text-text-secondary py-6 text-center">
              No API keys generated yet.
            </p>
          ) : (
            apiKeys.map((k) => (
              <SuperadminIntegrationsOverviewApiKeyCard
                key={k.id}
                apiKeyItem={k}
                onRotateKey={onRotateKey}
                onRevokeKey={onRevokeKey}
                onConfirmRevoke={onConfirmRevoke}
                copiedId={copiedId}
                onCopy={handleCopy}
              />
            ))
          )}
        </div>
      </div>

      {/* â”€â”€ Section 2: Rate Limits & IP Firewall â”€â”€ */}
      <SuperadminIntegrationsOverviewRateLimitForm
        rateLimits={rateLimits}
        onSaveRateLimits={onSaveRateLimits}
        isSavingLimits={isSavingLimits}
      />

      {/* â”€â”€ Modals â”€â”€ */}
      <SuperadminIntegrationsOverviewApiKeyGenerateModal
        isOpen={isGenerateModalOpen}
        onClose={() => setIsGenerateModalOpen(false)}
        onCreateKey={onCreateKey}
        isGenerating={isGenerating}
      />

      <SuperadminIntegrationsOverviewApiKeySecretModal
        newKeyResult={newKeyResult}
        onClose={onClearNewKeyResult}
      />
    </div>
  );
};
