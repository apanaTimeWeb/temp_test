// components/SuperadminIntegrationsOverviewApiKeySecretModal.tsx
// RESPONSIBILITY: One-time reveal modal for newly created API key secret with copy CTA.
// DATA FLOW: ApiKeyCreatedResult -> SuperadminIntegrationsOverviewApiKeySecretModal -> clipboard copy.
'use client';

import { AlertCircle, Copy, Key, Lock, X } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import type { ApiKeyCreatedResult } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/types/superadmin_integrations_overview.types';
import { ModalPortal } from '@/components/ui/ModalPortal';

interface SuperadminIntegrationsOverviewApiKeySecretModalProps {
  newKeyResult: ApiKeyCreatedResult | null;
  onClose: () => void;
}

export const SuperadminIntegrationsOverviewApiKeySecretModal: React.FC<
  SuperadminIntegrationsOverviewApiKeySecretModalProps
> = ({ newKeyResult, onClose }) => {
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => () => { if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current); }, []);

  if (!newKeyResult) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(newKeyResult.plainTextSecret);
    setCopied(true);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <ModalPortal><div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="api-secret-modal-title"
    >
      <div className="relative w-full max-w-lg rounded-2xl border border-border bg-overlay p-6 shadow-dialog text-text-primary motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-95 motion-safe:duration-150 space-y-4">
        <div className="flex items-start justify-between pb-3 border-b border-border">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-success-bg text-success-text border border-border">
              <Key size={18} />
            </span>
            <div>
              <h3 id="api-secret-modal-title" className="text-sm font-bold text-text-primary">
                API Key Generated Successfully
              </h3>
              <p className="text-xs text-text-secondary">Save your secret key immediately</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-text-secondary hover:text-text-primary hover:bg-surface-hover rounded-lg cursor-pointer motion-safe:transition-colors p-1"
            title="Close modal"
          >
            <X size={16} />
          </button>
        </div>

        <div className="rounded-xl border border-border bg-warning-bg p-3.5 space-y-2 text-xs">
          <p className="text-xs text-warning-text flex items-center gap-1.5 font-medium">
            <AlertCircle size={14} className="shrink-0 text-warning-text" />
            Please copy this secret key now. You will NOT be able to see it again!
          </p>
          <div className="flex items-center justify-between gap-2 rounded-xl bg-card p-3 font-mono text-xs border border-border">
            <span className="text-purple-text font-semibold break-all select-all">
              {newKeyResult.plainTextSecret}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 rounded-lg bg-surface border border-border px-2.5 py-1 text-xs font-semibold text-text-primary hover:bg-surface-hover cursor-pointer shrink-0 motion-safe:transition-colors"
            >
              <Copy size={12} />
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 text-xs text-text-secondary pt-1">
          <span className="flex items-center gap-1 font-mono">
            <Lock size={12} className="text-info-text" />
            Hashed with Argon2id before storage
          </span>
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-1.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary font-semibold text-xs shadow-card cursor-pointer motion-safe:transition-colors"
          >
            I Have Saved This Key
          </button>
        </div>
      </div>
    </div></ModalPortal>
  );
};
